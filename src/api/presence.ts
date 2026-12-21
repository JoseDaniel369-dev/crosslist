/**
 * Live presence and section split (`households/{hid}/sessions/{uid}`). Only written when the
 * section or the product changes: there is no heartbeat, to save Firestore's free quota.
 */
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import type { SectionId } from '../data/sections'
import type { Session } from '../domain/presence'
import { db } from '../lib/firebase'
import { millis, sectionOrOther } from './convert'
import { fireAndForget } from './errors'

/** Without a session (already deleted or never written) the server answers not-found or, with the rules, permission-denied. */
const GONE = ['not-found', 'permission-denied']

const sessionRef = (hid: string, uid: string) => doc(db, 'households', hid, 'sessions', uid)

export function subscribeSessions(hid: string, onData: (sessions: Session[]) => void): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'sessions'),
    (snap) =>
      onData(
        snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' })
          return {
            uid: d.id,
            storeId: typeof data.storeId === 'string' ? data.storeId : '',
            currentSectionId:
              typeof data.currentSectionId === 'string'
                ? sectionOrOther(data.currentSectionId)
                : null,
            done: typeof data.done === 'number' ? data.done : 0,
            total: typeof data.total === 'number' ? data.total : 0,
            assignedSections: Array.isArray(data.assignedSections)
              ? data.assignedSections.map(sectionOrOther)
              : [],
            updatedAt: millis(data.updatedAt),
          }
        }),
      ),
    (error) => console.error('presencia:', error),
  )
}

export interface PresenceUpdate {
  storeId: string
  currentSectionId: SectionId | null
  done: number
  total: number
  /** What is already assigned to me (kept: a presence write must not erase the split). */
  assignedSections: readonly SectionId[]
}

/** Writes where I am. No `await`: with no network it is queued. */
export function writePresence(hid: string, uid: string, update: PresenceUpdate): void {
  fireAndForget(
    setDoc(
      sessionRef(hid, uid),
      {
        storeId: update.storeId,
        currentSectionId: update.currentSectionId,
        done: Math.min(update.done, 500),
        total: Math.min(update.total, 500),
        assignedSections: [...update.assignedSections],
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ),
    'tu posición en la compra',
  )
}

/** I left target mode: I stop counting as "shopping", but I keep the split. */
export function leavePresence(hid: string, uid: string): void {
  fireAndForget(
    updateDoc(sessionRef(hid, uid), {
      total: 0,
      done: 0,
      currentSectionId: null,
      updatedAt: serverTimestamp(),
    }),
    'tu posición en la compra',
    GONE,
  )
}

/** The trip is over: my session is deleted (and the split with it). */
export function endPresence(hid: string, uid: string): void {
  fireAndForget(deleteDoc(sessionRef(hid, uid)), 'tu posición en la compra', GONE)
}

/** Splits sections for whoever is shopping (any member can; only the split changes). */
export function assignSections(hid: string, uid: string, sections: readonly SectionId[]): void {
  fireAndForget(
    updateDoc(sessionRef(hid, uid), {
      assignedSections: [...sections],
      updatedAt: serverTimestamp(),
    }),
    'el reparto de la compra',
    GONE,
  )
}
