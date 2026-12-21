/**
 * Household: create it, invite, join and each member's profile.
 * Writes that need no answer are fired without `await`.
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

/** Long, random invite code (24 URL-safe characters, 144 bits). */
export function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  const base64 = btoa(String.fromCharCode(...bytes))
  return base64.replaceAll('+', '-').replaceAll('/', '_')
}

/**
 * Creates a household and its creator's profile. Waits for the server to confirm the
 * household: until then the rules would refuse to listen to the document (it does not
 * exist yet) and to the profile (you are not a member yet). It is a first-time gesture that
 * already needs a connection. Returns the household id.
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
 * Leaves the household: deletes your own profile and removes you from `members` in a single batch. It waits
 * for the server's confirmation (a deliberate gesture that needs a connection). The products you added
 * stay on the household list. Throws if the server rejects it (e.g. you are the last member).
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
 * Listens to the household. `null` = it no longer exists on the server. `pending` means
 * the document is a local write not confirmed yet (just created): until
 * it is confirmed, the server would reject reads of its subcollections.
 * A permission failure (not a member) calls `onDenied`; with no network the
 * cache keeps being served.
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

/** Saves your own profile: created once (with a join date) and then only edited. */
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

/** Creates an invite and returns its code right away. */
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

/** Reads which household a code points to. `null` if it does not exist or is no longer valid. */
export async function readInvite(code: string): Promise<Invite | null> {
  try {
    const snap = await getDoc(doc(db, 'invites', code))
    return snap.exists() ? toInvite(snap) : null
  } catch (error) {
    if (errorCode(error) === 'permission-denied') return null
    throw error
  }
}

/** Joins the household of an invite. Throws `Error('invite-invalid')` if the code is not valid. */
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
    // If you were already a member (opened the link twice), carry on.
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
