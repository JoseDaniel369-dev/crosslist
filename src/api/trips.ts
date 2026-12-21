/**
 * Historial de compras y progreso de juego del hogar (lectura). Las compras se crean al terminar
 * (`api/catalog.ts` → `finishTrip`) y nunca se reescriben.
 */
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import type { Gamification } from '../domain/achievements'
import type { Trip } from '../domain/types'
import { db } from '../lib/firebase'
import { toGamification, toTrip } from './convert'

/** Cuántas compras recientes se leen: bastan para el historial y las estadísticas. */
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

/** `null` = el hogar aún no ha ganado nada. */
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
