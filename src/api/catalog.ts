/**
 * Household memory: the store with its section order, the products
 * (chosen section and last price) and the finished trips.
 */
import {
  collection,
  deleteField,
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type WriteBatch,
} from 'firebase/firestore'
import { DEFAULT_SECTION_ORDER, type SectionId } from '../data/sections'
import type { Gamification } from '../domain/achievements'
import { DEFAULT_STORE_ID } from '../domain/stores'
import { tripIdFor, type TripSummary } from '../domain/trip'
import type { ProductMemory, Store } from '../domain/types'
import { db } from '../lib/firebase'
import { toProduct, toStore } from './convert'
import { errorCode, fireAndForget } from './errors'
import { commitEach, commitInChunks } from './items'

export const DEFAULT_STORE_NAME = 'Mi súper'

const storeRef = (hid: string, id: string) => doc(db, 'households', hid, 'stores', id)
const productRef = (hid: string, normName: string) =>
  doc(db, 'households', hid, 'products', normName)

/**
 * Listens to the household's stores. `fromCache` warns that the list still comes from the local cache: an
 * empty list only means "no stores" once the server has answered.
 */
export function subscribeStores(
  hid: string,
  onData: (stores: Store[], fromCache: boolean) => void,
): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'stores'),
    (snap) => onData(snap.docs.map(toStore), snap.metadata.fromCache),
    (error) => console.error('tiendas:', error),
  )
}

export function createDefaultStore(hid: string): void {
  fireAndForget(
    setDoc(storeRef(hid, DEFAULT_STORE_ID), {
      name: DEFAULT_STORE_NAME,
      sectionOrder: [...DEFAULT_SECTION_ORDER],
    }),
    'la tienda',
  )
}

export function saveSectionOrder(hid: string, storeId: string, order: readonly SectionId[]): void {
  fireAndForget(
    updateDoc(storeRef(hid, storeId), { sectionOrder: [...order] }),
    'el orden de la tienda',
  )
}

export function renameStore(hid: string, storeId: string, name: string): void {
  fireAndForget(updateDoc(storeRef(hid, storeId), { name }), 'el nombre de la tienda')
}

/** Creates a new store with the given section order and returns its id right away. */
export function createStore(hid: string, name: string, order: readonly SectionId[]): string {
  const ref = doc(collection(db, 'households', hid, 'stores'))
  fireAndForget(setDoc(ref, { name, sectionOrder: [...order] }), 'la tienda')
  return ref.id
}

/**
 * Deletes a store and cleans its leftovers in the product memory (prices and learned position):
 * the rules cap those maps at 10 entries, so they cannot pile up stores that no longer exist.
 * Old trips keep their `storeId`; the history shows them as a deleted store.
 */
export function deleteStore(
  hid: string,
  storeId: string,
  products: ReadonlyMap<string, ProductMemory>,
): void {
  const operations: ((batch: WriteBatch) => void)[] = [
    (batch) => batch.delete(storeRef(hid, storeId)),
  ]
  for (const product of products.values()) {
    if (!(storeId in product.prices) && !(storeId in product.rank)) continue
    operations.push((batch) =>
      batch.update(productRef(hid, product.normName), {
        ...(storeId in product.prices && { [`prices.${storeId}`]: deleteField() }),
        ...(storeId in product.rank && { [`rank.${storeId}`]: deleteField() }),
      }),
    )
  }
  commitInChunks(operations, 'borrar la tienda')
}

export function subscribeProducts(
  hid: string,
  onData: (products: ProductMemory[]) => void,
): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'products'),
    (snap) => onData(snap.docs.map(toProduct)),
    (error) => console.error('productos:', error),
  )
}

/** Remembers, for the whole household, the section chosen for a product. */
export function rememberSection(
  hid: string,
  current: ProductMemory | undefined,
  normName: string,
  displayName: string,
  sectionId: SectionId,
): void {
  if (!normName) return
  const ref = productRef(hid, normName)
  fireAndForget(
    current
      ? updateDoc(ref, { sectionId })
      : setDoc(ref, { displayName, sectionId, timesBought: 0, lastBoughtAt: null }),
    'la sección del producto',
  )
}

/**
 * Closes the trip in a single batch: saves the trip, takes off the list what
 * went into the cart (and remembers its section and last price), and moves back
 * to pending what was not available, for next time.
 */
export interface FinishExtras {
  /** Budget set for this trip, if any. */
  budgetCents: number | null
  /** Learned route positions (already blended with the previous ones), by `normName`. */
  ranks: Readonly<Record<string, number>>
  /** Score and trip data; `null` in zen mode (nothing about the game is scored or saved). */
  score: { score: number; backtracks: number; forgotten: number } | null
  /** Household game progress already updated with this trip; `null` in zen mode. */
  gamification: Gamification | null
}

export function finishTrip(
  hid: string,
  storeId: string,
  summary: TripSummary,
  products: ReadonlyMap<string, ProductMemory>,
  extras: FinishExtras,
): void {
  // Nothing to close (e.g. another member already finished the trip and the products are gone).
  if (summary.purchased.length === 0 && summary.notFound.length === 0) return
  // Deterministic id: if another member closes this same trip at the same time, the second batch collides with
  // the saved trip and fails as a whole (trips are never rewritten), without duplicating it or counting twice
  // veces `timesBought`.
  const tripRef = doc(
    db,
    'households',
    hid,
    'trips',
    tripIdFor([...summary.purchased, ...summary.notFound]),
  )
  const operations: ((batch: WriteBatch) => void)[] = [
    (batch) =>
      batch.set(tripRef, {
        storeId,
        startedAt: Timestamp.fromMillis(summary.startedAt),
        endedAt: serverTimestamp(),
        participants: summary.participants,
        sequence: summary.sequence,
        missing: summary.missing,
        totalCents: summary.totalCents,
        ...(extras.budgetCents != null && { budgetCents: extras.budgetCents }),
        ...(extras.score && {
          score: extras.score.score,
          backtracks: extras.score.backtracks,
          forgotten: extras.score.forgotten,
        }),
      }),
  ]
  if (extras.gamification) {
    const meta = extras.gamification
    // Goes in the same batch as the trip: if the trip was already saved, this is not applied either.
    operations.push((batch) =>
      batch.set(doc(db, 'households', hid, 'meta', 'gamification'), {
        streak: meta.streak,
        bestStreak: meta.bestStreak,
        lastPerfectWeek: meta.lastPerfectWeek,
        records: meta.records,
        counters: meta.counters,
        unlocked: meta.unlocked,
      }),
    )
  }

  // Partial purchases are not deleted: they stay on the list with what was missing (below).
  const partialIds = new Set(summary.partial.map((p) => p.item.id))
  for (const item of summary.purchased) {
    if (!partialIds.has(item.id)) {
      operations.push((batch) => batch.delete(doc(db, 'households', hid, 'items', item.id)))
    }
    if (!item.normName) continue
    const previous = products.get(item.normName)?.prices[storeId]?.lastCents ?? null
    operations.push((batch) =>
      batch.set(
        productRef(hid, item.normName),
        {
          displayName: item.name,
          sectionId: item.sectionId,
          timesBought: increment(1),
          lastBoughtAt: serverTimestamp(),
          ...(item.priceCents != null && {
            prices: {
              [storeId]: { lastCents: item.priceCents, prevCents: previous, at: serverTimestamp() },
            },
          }),
          ...(extras.ranks[item.normName] !== undefined && {
            rank: { [storeId]: extras.ranks[item.normName] },
          }),
        },
        { merge: true },
      ),
    )
  }

  commitInChunks(operations, 'terminar la compra', async (error) => {
    if (errorCode(error) !== 'permission-denied') return false
    // Only benign if the trip is already saved (another member closed it); otherwise it is a real rejection.
    return getDoc(tripRef).then(
      (snap) => snap.exists(),
      () => false,
    )
  })

  // What was missing from a partial purchase goes back to pending with the quantity still to get.
  commitEach(
    summary.partial.map(
      ({ item, remaining }) =>
        (batch: WriteBatch) =>
          batch.update(doc(db, 'households', hid, 'items', item.id), {
            status: 'pending',
            qty: remaining,
            qtyInCart: null,
            priceCents: null,
            checkedAt: null,
            checkedBy: null,
          }),
    ),
    'terminar la compra',
  )

  // Reopening what was not available goes separately: an `update` on a product another member deleted
  // makes its batch fail, and it must not take the saved trip down with it.
  commitEach(
    summary.notFound.map(
      (item) => (batch: WriteBatch) =>
        batch.update(doc(db, 'households', hid, 'items', item.id), {
          status: 'pending',
          priceCents: null,
          checkedAt: null,
          checkedBy: null,
        }),
    ),
    'terminar la compra',
  )
}
