import { signInAnonymously } from 'firebase/auth'
import { auth } from '../lib/firebase'

/**
 * Sesión anónima automática: sin registro. Si ya hay una sesión guardada en el
 * dispositivo se reutiliza (sin red también); la primera vez hace falta
 * conexión. Devuelve el uid.
 */
export async function signInIfNeeded(): Promise<string> {
  await auth.authStateReady()
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user
  return user.uid
}
