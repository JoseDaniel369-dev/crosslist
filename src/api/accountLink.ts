/**
 * Cuenta de Google opcional. La sesión anónima se vincula a Google conservando el mismo uid: no se
 * pierde nada y el hogar se puede recuperar en otro dispositivo. Requiere activar el proveedor de
 * Google en la consola de Firebase y autorizar el dominio de Hosting (ver docs/PUESTA-EN-MARCHA.md).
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

/** Cuenta de Google vinculada a esta sesión, si la hay. */
export function linkedAccount(user: User | null = auth.currentUser): LinkedAccount | null {
  const google = user?.providerData.find((p) => p.providerId === 'google.com')
  return google ? { email: google.email ?? user?.email ?? null } : null
}

export type LinkResult =
  /** Vinculada: mismo uid, nada que recuperar. */
  | { status: 'linked' }
  /** Esa cuenta de Google ya existía: se ha entrado en ella y el uid ha cambiado. */
  | { status: 'switched'; uid: string }
  | { status: 'cancelled' }
  /** Se ha pasado a la redirección: la página se recarga y el resultado llega al arrancar. */
  | { status: 'redirecting' }

/** Errores de los que se puede reintentar con una redirección (móviles que bloquean ventanas). */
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

/** Vincula la sesión anónima a Google (o entra en la cuenta si ya estaba en uso). */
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

/** En un dispositivo nuevo: entrar con una cuenta de Google ya vinculada para recuperar el hogar. */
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
 * Resultado de una vinculación por redirección, al arrancar. `null` si no venimos de una.
 * Si la cuenta ya existía, entra en ella.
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

/** El hogar al que pertenece este uid (el más antiguo si hubiera varios), o `null`. */
export async function findHouseholdOf(uid: string): Promise<string | null> {
  const snap = await getDocs(
    query(collection(db, 'households'), where('members', 'array-contains', uid)),
  )
  const sorted = snap.docs
    .map((d) => ({ id: d.id, at: d.data().createdAt?.toMillis?.() ?? 0 }))
    .sort((a, b) => a.at - b.at)
  return sorted[0]?.id ?? null
}
