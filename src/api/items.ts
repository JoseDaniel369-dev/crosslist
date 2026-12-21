/**
 * Productos de la lista del hogar. Todas las escrituras se lanzan sin `await`:
 * la propia caché local de Firestore devuelve el cambio al instante a los
 * oyentes, también sin red, y sincroniza al volver la conexión.
 */
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore'
import type { SectionId } from '../data/sections'
import type { Item, ItemState, NewItem } from '../domain/types'
import { db } from '../lib/firebase'
import { toItem } from './convert'
import { fireAndForget } from './errors'

/** Firestore admite 500 operaciones por lote; se deja margen. */
const BATCH_LIMIT = 400

export interface ItemEdit {
  name?: string
  normName?: string
  qty?: number | null
  unit?: string | null
  note?: string | null
  sectionId?: SectionId
}

const itemRef = (hid: string, id: string) => doc(db, 'households', hid, 'items', id)

/**
 * Ejecuta operaciones en lotes de tamaño seguro, sin esperar. Si un lote falla, `isBenign` puede
 * decidir que el fallo es esperable (p. ej. otro miembro ya hizo lo mismo) y no avisar.
 */
export function commitInChunks(
  operations: readonly ((batch: WriteBatch) => void)[],
  what: string,
  isBenign?: (error: unknown) => Promise<boolean>,
): void {
  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    for (const op of operations.slice(i, i + BATCH_LIMIT)) op(batch)
    const commit = batch.commit()
    fireAndForget(
      isBenign
        ? commit.catch(async (error: unknown) => {
            if (!(await isBenign(error))) throw error
          })
        : commit,
      what,
    )
  }
}

/**
 * Un `update` sobre un producto que otro miembro ya borró llega como `not-found` en el emulador y
 * como `permission-denied` con las reglas (no hay `resource` contra el que validar la firma).
 */
const GONE_ITEM_CODES = ['not-found', 'permission-denied']

/**
 * Una operación por lote. Un lote es atómico: si una sola operación falla (típico: `update` de un
 * producto que otro miembro acaba de borrar), caen todas. Con un lote por operación solo cae la
 * afectada, y ese fallo no se avisa: el producto ya no existe y la lista lo refleja. Solo se usa en
 * actualizaciones de productos que pueden haber desaparecido.
 */
export function commitEach(
  operations: readonly ((batch: WriteBatch) => void)[],
  what: string,
): void {
  for (const op of operations) {
    const batch = writeBatch(db)
    op(batch)
    fireAndForget(batch.commit(), what, GONE_ITEM_CODES)
  }
}

export function subscribeItems(
  hid: string,
  onData: (items: Item[]) => void,
  onError: (error: unknown) => void,
): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'items'),
    (snap) => onData(snap.docs.map(toItem)),
    onError,
  )
}

/** Añade productos nuevos (siempre pendientes). Devuelve sus ids al instante. */
export function addItems(hid: string, uid: string, drafts: readonly NewItem[]): string[] {
  const ids: string[] = []
  const operations = drafts.map((draft) => {
    const ref = doc(collection(db, 'households', hid, 'items'))
    ids.push(ref.id)
    return (batch: WriteBatch) =>
      batch.set(ref, {
        ...draft,
        status: 'pending',
        priceCents: null,
        qtyInCart: null,
        addedBy: uid,
        addedAt: serverTimestamp(),
        checkedAt: null,
        checkedBy: null,
      })
  })
  commitInChunks(operations, drafts.length === 1 ? 'el producto' : 'los productos')
  return ids
}

/**
 * Cambia el estado de uno o varios productos. Quien lo hace queda firmado con
 * la hora del servidor; al volver a pendiente se borra la firma.
 */
export function setItemStates(hid: string, uid: string, states: readonly ItemState[]): void {
  commitEach(
    states.map(
      (s) => (batch) =>
        batch.update(itemRef(hid, s.id), {
          status: s.status,
          priceCents: s.priceCents,
          qtyInCart: s.qtyInCart ?? null,
          checkedAt: s.status === 'pending' ? null : serverTimestamp(),
          checkedBy: s.status === 'pending' ? null : uid,
        }),
    ),
    'el estado del producto',
  )
}

export function editItem(hid: string, id: string, changes: ItemEdit): void {
  commitInChunks([(batch) => batch.update(itemRef(hid, id), { ...changes })], 'el producto')
}

export function deleteItems(hid: string, ids: readonly string[]): void {
  commitInChunks(
    ids.map((id) => (batch) => batch.delete(itemRef(hid, id))),
    'borrar productos',
  )
}
