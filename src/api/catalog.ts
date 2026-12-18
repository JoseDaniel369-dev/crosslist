/**
 * Memoria del hogar: la tienda con su orden de secciones, los productos
 * (sección elegida y último precio) y las compras terminadas.
 */
import {
  collection,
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
import { tripIdFor, type TripSummary } from '../domain/trip'
import type { ProductMemory, Store } from '../domain/types'
import { db } from '../lib/firebase'
import { toProduct, toStore } from './convert'
import { errorCode, fireAndForget } from './errors'
import { commitEach, commitInChunks } from './items'

/** En F1 cada hogar tiene una sola tienda; F2 permite varias. */
export const DEFAULT_STORE_ID = 'principal'
export const DEFAULT_STORE_NAME = 'Mi súper'

const storeRef = (hid: string, id: string) => doc(db, 'households', hid, 'stores', id)
const productRef = (hid: string, normName: string) =>
  doc(db, 'households', hid, 'products', normName)

/** Escucha la tienda. `null` = no existe todavía en el servidor. */
export function subscribeStore(
  hid: string,
  storeId: string,
  onData: (store: Store | null) => void,
): () => void {
  return onSnapshot(
    storeRef(hid, storeId),
    (snap) => {
      if (snap.exists()) onData(toStore(snap))
      else if (!snap.metadata.fromCache) onData(null)
    },
    (error) => console.error('tienda:', error),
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

/** Recuerda para todo el hogar la sección elegida para un producto. */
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
 * Cierra la compra en un solo lote: guarda la compra, saca de la lista lo que
 * entró al carro (y recuerda su sección y su último precio), y devuelve a
 * pendientes lo que no había para la próxima.
 */
export function finishTrip(
  hid: string,
  storeId: string,
  summary: TripSummary,
  products: ReadonlyMap<string, ProductMemory>,
): void {
  // Nada que cerrar (p. ej. otro miembro ya terminó la compra y los productos han desaparecido).
  if (summary.purchased.length === 0 && summary.notFound.length === 0) return
  // Id determinista: si otro miembro cierra esta misma compra a la vez, el segundo lote choca con
  // la compra ya guardada y cae entero (las compras no se reescriben), sin duplicarla ni contar dos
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
      }),
  ]

  for (const item of summary.purchased) {
    operations.push((batch) => batch.delete(doc(db, 'households', hid, 'items', item.id)))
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
        },
        { merge: true },
      ),
    )
  }

  commitInChunks(operations, 'terminar la compra', async (error) => {
    if (errorCode(error) !== 'permission-denied') return false
    // Solo es benigno si la compra ya está guardada (la cerró otro miembro); si no, es un rechazo real.
    return getDoc(tripRef).then(
      (snap) => snap.exists(),
      () => false,
    )
  })

  // Reabrir lo que no había va aparte: un `update` sobre un producto que otro miembro borró
  // hace fallar su lote, y no debe llevarse por delante la compra guardada.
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
