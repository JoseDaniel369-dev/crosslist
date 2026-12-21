/**
 * Backup (import) and "delete my data". Here we do wait for the network: these are deliberate,
 * rare gestures, and the person needs to know whether they worked.
 */
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  query,
  where,
  writeBatch,
  type DocumentReference,
  type WriteBatch,
} from 'firebase/firestore'
import type { Backup } from '../domain/backup'
import { MAX_TEMPLATES } from '../domain/templates'
import { deleteUser, signOut } from 'firebase/auth'
import { auth, db } from '../lib/firebase'
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore'
import { errorCode } from './errors'
import { leaveHousehold } from './households'

const BATCH = 400

async function commitAll(operations: readonly ((batch: WriteBatch) => void)[]): Promise<void> {
  for (let i = 0; i < operations.length; i += BATCH) {
    const batch = writeBatch(db)
    for (const op of operations.slice(i, i + BATCH)) op(batch)
    await batch.commit()
  }
}

export interface ImportResult {
  stores: number
  products: number
  templates: number
  /** New trips; the ones already there are skipped (the history is not rewritten). */
  trips: number
}

/**
 * Restores a backup. Stores and products with the same id are overwritten; trips that
 * already exist are kept (the rules do not allow rewriting the history) and templates are added
 * up to the limit.
 */
export async function importBackup(
  hid: string,
  backup: Backup,
  existingTemplates: number,
): Promise<ImportResult> {
  const base = (...path: string[]) => doc(db, 'households', hid, ...(path as [string, ...string[]]))
  const operations: ((batch: WriteBatch) => void)[] = []

  for (const s of backup.stores) {
    operations.push((b) =>
      b.set(base('stores', s.id), { name: s.name, sectionOrder: s.sectionOrder }),
    )
  }
  for (const p of backup.products) {
    operations.push((b) =>
      b.set(base('products', p.normName), {
        displayName: p.displayName,
        sectionId: p.sectionId,
        timesBought: p.timesBought,
        lastBoughtAt: p.lastBoughtAt === null ? null : Timestamp.fromMillis(p.lastBoughtAt),
        prices: Object.fromEntries(
          Object.entries(p.prices).map(([storeId, v]) => [
            storeId,
            { lastCents: v.lastCents, prevCents: v.prevCents, at: Timestamp.fromMillis(v.at) },
          ]),
        ),
        rank: p.rank,
      }),
    )
  }
  const room = Math.max(MAX_TEMPLATES - existingTemplates, 0)
  const templates = backup.templates.slice(0, room)
  for (const t of templates) {
    const ref = doc(collection(db, 'households', hid, 'templates'))
    operations.push((b) => b.set(ref, { name: t.name, items: t.items }))
  }
  await commitAll(operations)

  // Trips go one by one: the rules reject the ones that already exist and they must not bring down the rest.
  let trips = 0
  for (const t of backup.trips) {
    const batch = writeBatch(db)
    batch.set(base('trips', t.id), {
      storeId: t.storeId,
      startedAt: Timestamp.fromMillis(t.startedAt),
      endedAt: Timestamp.fromMillis(t.endedAt),
      participants: [],
      sequence: t.sequence.map((s) => ({ ...s, by: '' })),
      missing: t.missing,
      totalCents: t.totalCents,
      ...(t.budgetCents !== null && { budgetCents: t.budgetCents }),
      ...(t.score !== null && { score: t.score }),
      ...(t.backtracks !== null && { backtracks: t.backtracks }),
      ...(t.forgotten !== null && { forgotten: t.forgotten }),
    })
    try {
      await batch.commit()
      trips += 1
    } catch (error) {
      if (errorCode(error) !== 'permission-denied') throw error
    }
  }

  return {
    stores: backup.stores.length,
    products: backup.products.length,
    templates: templates.length,
    trips,
  }
}

const SUBCOLLECTIONS = [
  'items',
  'products',
  'trips',
  'stores',
  'templates',
  'meta',
  'sessions',
  // Your own profile goes last: while it remains, I am still a member for the rules.
  'members',
] as const

async function deleteCollection(hid: string, name: string): Promise<void> {
  const snap = await getDocs(collection(db, 'households', hid, name))
  const refs = snap.docs.map((d) => d.ref)
  await commitAll(refs.map((ref: DocumentReference) => (b) => b.delete(ref)))
}

/**
 * Deletes everything of the user:
 * - only member: empties the household (subcollections, invites and the household itself);
 * - with more members: leaves the household (what they added stays for the others).
 * The sign-in account is deleted separately (`deleteSignIn`).
 *
 * If it is interrupted halfway, the household still exists and running it again is enough: deleting is idempotent.
 */
export async function deleteMyData(hid: string, uid: string): Promise<void> {
  // Ask the server, not what is on screen: with members not loaded yet (or no network)
  // we could think we are alone and empty the others' list. With no network it throws and deletes nothing.
  const home = await getDocFromServer(doc(db, 'households', hid))
  const members: unknown = home.data()?.members
  const onlyMember = Array.isArray(members) && members.length === 1 && members[0] === uid
  if (onlyMember) {
    for (const name of SUBCOLLECTIONS) await deleteCollection(hid, name)
    const invites = await getDocs(query(collection(db, 'invites'), where('householdId', '==', hid)))
    await commitAll(invites.docs.map((d) => (b: WriteBatch) => b.delete(d.ref)))
    await deleteDoc(doc(db, 'households', hid))
  } else {
    await leaveHousehold(hid, uid)
  }
}

/**
 * Deletes the sign-in account (anonymous or Google). If Firebase asks to sign in again (old
 * Google account), it only signs out: the data is already deleted and the account is left empty.
 */
export async function deleteSignIn(): Promise<'deleted' | 'signed-out'> {
  const user = auth.currentUser
  if (!user) return 'deleted'
  try {
    await deleteUser(user)
    return 'deleted'
  } catch (error) {
    if (errorCode(error) !== 'auth/requires-recent-login') throw error
    await signOut(auth)
    return 'signed-out'
  }
}

/** Clears Firestore's local cache (IndexedDB). It leaves the connection terminated: a reload is needed. */
export async function wipeLocalCache(): Promise<void> {
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (error) {
    console.error('vaciar la caché local:', error)
  }
}
