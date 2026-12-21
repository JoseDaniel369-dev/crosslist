/**
 * Products on the household list. Every write is fired without `await`:
 * Firestore's own local cache returns the change to the listeners right
 * away, offline too, and syncs when the connection is back.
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

/** Firestore allows 500 operations per batch; leave some margin. */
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
 * Runs operations in safely sized batches, without waiting. If a batch fails, `isBenign` can
 * decide the failure is expected (e.g. another member already did the same) and not warn.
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
 * An `update` on a product another member already deleted arrives as `not-found` in the emulator and
 * as `permission-denied` with the rules (there is no `resource` to validate the signature against).
 */
const GONE_ITEM_CODES = ['not-found', 'permission-denied']

/**
 * One operation per batch. A batch is atomic: if a single operation fails (typically an `update` of a
 * product another member just deleted), they all fail. With one batch per operation only the affected
 * one fails, and that failure is not reported: the product no longer exists and the list reflects it. Only used for
 * updates of products that may have disappeared.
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

/** Adds new products (always pending). Returns their ids right away. */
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
 * Changes the status of one or more products. Whoever does it is signed with
 * the server time; moving back to pending clears the signature.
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
