/**
 * Copia de seguridad (importar) y «borrar mis datos». Aquí sí se espera a la red: son gestos
 * deliberados y poco frecuentes, y la persona necesita saber si han funcionado.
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
  /** Compras nuevas; las que ya estaban se saltan (el historial no se reescribe). */
  trips: number
}

/**
 * Restaura una copia. Las tiendas y los productos con el mismo id se sobrescriben; las compras que
 * ya existen se respetan (las reglas no dejan reescribir el historial) y las plantillas se suman
 * hasta el tope.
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

  // Las compras van de una en una: las que ya existen las rechazan las reglas y no deben tumbar al resto.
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
  // La propia ficha va la última: mientras quede, sigo siendo miembro para las reglas.
  'members',
] as const

async function deleteCollection(hid: string, name: string): Promise<void> {
  const snap = await getDocs(collection(db, 'households', hid, name))
  const refs = snap.docs.map((d) => d.ref)
  await commitAll(refs.map((ref: DocumentReference) => (b) => b.delete(ref)))
}

/**
 * Borra todo lo del usuario:
 * - único miembro: vacía el hogar (subcolecciones, invitaciones y el propio hogar);
 * - con más miembros: sale del hogar (lo suyo en él se queda para los demás).
 * La cuenta de acceso se borra aparte (`deleteSignIn`).
 *
 * Si se corta a medias, el hogar sigue existiendo y basta con repetirlo: borrar es idempotente.
 */
export async function deleteMyData(hid: string, uid: string): Promise<void> {
  // Se pregunta al servidor, no a lo que haya en pantalla: con miembros aún sin cargar (o sin red)
  // se podría creer que se está solo y vaciar la lista de los demás. Sin red, lanza y no borra nada.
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
 * Borra la cuenta de acceso (anónima o de Google). Si Firebase pide volver a iniciar sesión (cuenta
 * de Google antigua), solo cierra la sesión: los datos ya están borrados y el acceso queda vacío.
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

/** Vacía la caché local de Firestore (IndexedDB). Deja la conexión terminada: hay que recargar. */
export async function wipeLocalCache(): Promise<void> {
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (error) {
    console.error('vaciar la caché local:', error)
  }
}
