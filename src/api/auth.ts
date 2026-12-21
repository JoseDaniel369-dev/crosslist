import { signInAnonymously } from 'firebase/auth'
import { auth } from '../lib/firebase'

/**
 * Automatic anonymous session: no sign-up. If a session is already stored on the
 * device it is reused (offline too); the first time needs a
 * connection. Returns the uid.
 */
export async function signInIfNeeded(): Promise<string> {
  await auth.authStateReady()
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user
  return user.uid
}
