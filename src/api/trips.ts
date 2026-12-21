/**
 * Trip history and household game progress (reading). Trips are created when finishing
 * (`api/catalog.ts` → `finishTrip`) and are never rewritten.
 */
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import type { Gamification } from '../domain/achievements'
import type { Trip } from '../domain/types'
import { db } from '../lib/firebase'
import { toGamification, toTrip } from './convert'

/** How many recent trips are read: enough for the history and the stats. */
export const HISTORY_LIMIT = 120

export function subscribeTrips(hid: string, onData: (trips: Trip[]) => void): () => void {
  return onSnapshot(
    query(
      collection(db, 'households', hid, 'trips'),
      orderBy('endedAt', 'desc'),
      limit(HISTORY_LIMIT),
    ),
    (snap) => onData(snap.docs.map(toTrip)),
    (error) => console.error('historial:', error),
  )
}

/** `null` = the household has not won anything yet. */
export function subscribeGamification(
  hid: string,
  onData: (meta: Gamification | null) => void,
): () => void {
  return onSnapshot(
    doc(db, 'households', hid, 'meta', 'gamification'),
    (snap) => onData(snap.exists() ? toGamification(snap) : null),
    (error) => console.error('progreso:', error),
  )
}
