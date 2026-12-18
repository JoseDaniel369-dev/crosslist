/**
 * Hogar: crearlo, invitar, unirse y la ficha de cada miembro.
 * Las escrituras que no necesitan respuesta se lanzan sin `await`.
 */
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import type { Household, Invite, Member } from '../domain/types'
import { db } from '../lib/firebase'
import { toHousehold, toInvite, toMember } from './convert'
import { errorCode, fireAndForget } from './errors'

export interface MemberProfile {
  displayName: string
  color: string
}

const householdRef = (hid: string) => doc(db, 'households', hid)
const memberRef = (hid: string, uid: string) => doc(db, 'households', hid, 'members', uid)

/** Código de invitación largo y aleatorio (24 caracteres URL-safe, 144 bits). */
export function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  const base64 = btoa(String.fromCharCode(...bytes))
  return base64.replaceAll('+', '-').replaceAll('/', '_')
}

/**
 * Crea un hogar y la ficha de su creador. Espera a que el servidor confirme el
 * hogar: hasta entonces las reglas rechazarían escuchar el documento (aún no
 * existe) y la ficha (aún no eres miembro). Es un gesto de primera vez, que ya
 * exige conexión. Devuelve el id del hogar.
 */
export async function createHousehold(
  uid: string,
  name: string,
  profile: MemberProfile,
): Promise<string> {
  const ref = doc(collection(db, 'households'))
  await setDoc(ref, { name, members: [uid], createdAt: serverTimestamp() })
  fireAndForget(
    setDoc(memberRef(ref.id, uid), { ...profile, joinedAt: serverTimestamp() }),
    'tu ficha de miembro',
  )
  return ref.id
}

/**
 * Sale del hogar: borra la propia ficha y se quita de `members` en un solo lote. Se espera la
 * confirmación del servidor (es un gesto deliberado y necesita conexión). Los productos que añadió
 * se quedan en la lista del hogar. Lanza si el servidor lo rechaza (p. ej. es el último miembro).
 */
export async function leaveHousehold(hid: string, uid: string): Promise<void> {
  const batch = writeBatch(db)
  batch.delete(memberRef(hid, uid))
  batch.update(householdRef(hid), { members: arrayRemove(uid) })
  await batch.commit()
}

export function renameHousehold(hid: string, name: string): void {
  fireAndForget(updateDoc(householdRef(hid), { name }), 'el nombre del hogar')
}

/**
 * Escucha el hogar. `null` = ya no existe en el servidor. `pending` indica que
 * el documento es una escritura local aún sin confirmar (recién creado): hasta
 * que se confirme, el servidor rechazaría las lecturas de sus subcolecciones.
 * Un fallo de permisos (no es miembro) llama a `onDenied`; sin red se sigue
 * sirviendo la caché.
 */
export function subscribeHousehold(
  hid: string,
  onData: (household: Household | null, pending: boolean) => void,
  onDenied: () => void,
): () => void {
  return onSnapshot(
    householdRef(hid),
    (snap) => {
      if (snap.exists()) onData(toHousehold(snap), snap.metadata.hasPendingWrites)
      else if (!snap.metadata.fromCache) onData(null, false)
    },
    (error) => {
      if (errorCode(error) === 'permission-denied') onDenied()
      else console.error('hogar:', error)
    },
  )
}

export function subscribeMembers(hid: string, onData: (members: Member[]) => void): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'members'),
    (snap) => onData(snap.docs.map(toMember).sort((a, b) => a.joinedAt - b.joinedAt)),
    (error) => console.error('miembros:', error),
  )
}

/** Guarda la ficha propia: se crea una vez (con fecha de ingreso) y después solo se edita. */
export function saveMemberProfile(
  hid: string,
  uid: string,
  profile: MemberProfile,
  alreadyExists: boolean,
): void {
  const ref = memberRef(hid, uid)
  fireAndForget(
    alreadyExists
      ? updateDoc(ref, { ...profile })
      : setDoc(ref, { ...profile, joinedAt: serverTimestamp() }),
    'tu ficha de miembro',
  )
}

/** Crea una invitación y devuelve su código al instante. */
export function createInvite(
  hid: string,
  uid: string,
  householdName: string,
  inviterName: string,
): string {
  const code = randomCode()
  fireAndForget(
    setDoc(doc(db, 'invites', code), {
      householdId: hid,
      householdName,
      createdBy: uid,
      inviterName,
      createdAt: serverTimestamp(),
    }),
    'la invitación',
  )
  return code
}

/** Lee a qué hogar apunta un código. `null` si no existe o ya no vale. */
export async function readInvite(code: string): Promise<Invite | null> {
  try {
    const snap = await getDoc(doc(db, 'invites', code))
    return snap.exists() ? toInvite(snap) : null
  } catch (error) {
    if (errorCode(error) === 'permission-denied') return null
    throw error
  }
}

/** Se une al hogar de una invitación. Lanza `Error('invite-invalid')` si el código no vale. */
export async function joinHousehold(
  code: string,
  uid: string,
  profile: MemberProfile,
): Promise<string> {
  const invite = await readInvite(code)
  if (!invite) throw new Error('invite-invalid')

  try {
    await updateDoc(householdRef(invite.householdId), {
      members: arrayUnion(uid),
      joinCode: code,
    })
  } catch (error) {
    // Si ya era miembro (abrió dos veces el enlace), seguir adelante.
    const alreadyMember = await getDoc(householdRef(invite.householdId)).then(
      (snap) => snap.exists(),
      () => false,
    )
    if (!alreadyMember) throw error
  }

  const existing = await getDoc(memberRef(invite.householdId, uid))
  saveMemberProfile(invite.householdId, uid, profile, existing.exists())
  return invite.householdId
}
