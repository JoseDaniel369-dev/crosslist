/**
 * Memoria del hogar: la tienda con su orden de secciones, los productos
 * (sección elegida y último precio) y las compras terminadas.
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
 * Escucha las tiendas del hogar. `fromCache` avisa de que la lista aún sale de la caché local: una
 * lista vacía solo significa «no hay tiendas» cuando el servidor ya ha respondido.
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

/** Crea una tienda nueva con el orden de secciones dado y devuelve su id al instante. */
export function createStore(hid: string, name: string, order: readonly SectionId[]): string {
  const ref = doc(collection(db, 'households', hid, 'stores'))
  fireAndForget(setDoc(ref, { name, sectionOrder: [...order] }), 'la tienda')
  return ref.id
}

/**
 * Borra una tienda y limpia sus restos en la memoria de productos (precios y posición aprendida):
 * las reglas limitan esos mapas a 10 entradas, así que no pueden acumular tiendas que ya no existen.
 * Las compras antiguas conservan su `storeId`; el historial las muestra como tienda eliminada.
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
export interface FinishExtras {
  /** Presupuesto que se puso a esta compra, si se puso. */
  budgetCents: number | null
  /** Posiciones aprendidas del recorrido (ya mezcladas con las previas), por `normName`. */
  ranks: Readonly<Record<string, number>>
  /** Puntuación y datos de la compra; `null` en modo zen (no se puntúa ni se guarda nada de juego). */
  score: { score: number; backtracks: number; forgotten: number } | null
  /** Progreso de juego del hogar ya actualizado con esta compra; `null` en modo zen. */
  gamification: Gamification | null
}

export function finishTrip(
  hid: string,
  storeId: string,
  summary: TripSummary,
  products: ReadonlyMap<string, ProductMemory>,
  extras: FinishExtras,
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
    // Va en el mismo lote que la compra: si la compra ya estaba guardada, esto tampoco se aplica.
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

  // Las compras parciales no se borran: se quedan en la lista con lo que faltó (más abajo).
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
    // Solo es benigno si la compra ya está guardada (la cerró otro miembro); si no, es un rechazo real.
    return getDoc(tripRef).then(
      (snap) => snap.exists(),
      () => false,
    )
  })

  // Lo que faltó de una compra parcial vuelve a pendiente con la cantidad que queda por conseguir.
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
