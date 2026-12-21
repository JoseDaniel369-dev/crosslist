/**
 * Optional Google account. The anonymous session is linked to Google keeping the same uid: nothing
 * is lost and the household can be recovered on another device. It requires enabling the Google
 * provider in the Firebase console and authorizing the Hosting domain (see README, Deployment).
 */
import {
  GoogleAuthProvider,
  getRedirectResult,
  linkWithPopup,
  linkWithRedirect,
  signInWithCredential,
  signInWithPopup,
  type AuthCredential,
  type User,
} from 'firebase/auth'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { errorCode } from './errors'

export interface LinkedAccount {
  email: string | null
}

/** Google account linked to this session, if any. */
export function linkedAccount(user: User | null = auth.currentUser): LinkedAccount | null {
  const google = user?.providerData.find((p) => p.providerId === 'google.com')
  return google ? { email: google.email ?? user?.email ?? null } : null
}

export type LinkResult =
  /** Linked: same uid, nothing to recover. */
  | { status: 'linked' }
  /** That Google account already existed: we signed into it and the uid has changed. */
  | { status: 'switched'; uid: string }
  | { status: 'cancelled' }
  /** Switched to the redirect: the page reloads and the result arrives at startup. */
  | { status: 'redirecting' }

/** Errors that can be retried with a redirect (phones that block pop-ups). */
const POPUP_FALLBACK = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
])

const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

function provider(): GoogleAuthProvider {
  const p = new GoogleAuthProvider()
  p.setCustomParameters({ prompt: 'select_account' })
  return p
}

async function switchTo(credential: AuthCredential): Promise<LinkResult> {
  const { user } = await signInWithCredential(auth, credential)
  return { status: 'switched', uid: user.uid }
}

/** Links the anonymous session to Google (or signs into the account if it was already in use). */
export async function linkGoogle(): Promise<LinkResult> {
  const user = auth.currentUser
  if (!user) throw new Error('No hay sesión.')
  try {
    await linkWithPopup(user, provider())
    return { status: 'linked' }
  } catch (error) {
    const code = errorCode(error)
    if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(error as never)
      if (credential) return switchTo(credential)
    }
    if (code && CANCELLED.has(code)) return { status: 'cancelled' }
    if (code && POPUP_FALLBACK.has(code)) {
      await linkWithRedirect(user, provider())
      return { status: 'redirecting' }
    }
    throw error
  }
}

/** On a new device: sign in with an already linked Google account to recover the household. */
export async function signInWithGoogle(): Promise<LinkResult> {
  try {
    const { user } = await signInWithPopup(auth, provider())
    return { status: 'switched', uid: user.uid }
  } catch (error) {
    const code = errorCode(error)
    if (code && CANCELLED.has(code)) return { status: 'cancelled' }
    throw error
  }
}

/**
 * Result of a redirect link, at startup. `null` if we did not come from one.
 * If the account already existed, signs into it.
 */
export async function finishRedirect(): Promise<LinkResult | null> {
  try {
    const result = await getRedirectResult(auth)
    return result ? { status: 'linked' } : null
  } catch (error) {
    if (errorCode(error) === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(error as never)
      if (credential) return switchTo(credential)
    }
    console.error('vincular con Google (redirección):', error)
    return null
  }
}

/** The household this uid belongs to (the oldest one if there were several), or `null`. */
export async function findHouseholdOf(uid: string): Promise<string | null> {
  const snap = await getDocs(
    query(collection(db, 'households'), where('members', 'array-contains', uid)),
  )
  const sorted = snap.docs
    .map((d) => ({ id: d.id, at: d.data().createdAt?.toMillis?.() ?? 0 }))
    .sort((a, b) => a.at - b.at)
  return sorted[0]?.id ?? null
}
