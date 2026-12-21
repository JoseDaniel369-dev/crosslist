/**
 * Presencia en vivo y reparto de secciones (`households/{hid}/sessions/{uid}`). Solo se escribe al
 * cambiar de sección o de producto: no hay latido, para no gastar la cuota gratuita de Firestore.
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

/** Sin sesión (ya borrada o nunca escrita) el servidor responde not-found o, con las reglas, permission-denied. */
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
  /** Lo que ya tiene asignado (se conserva: una escritura de presencia no debe borrar el reparto). */
  assignedSections: readonly SectionId[]
}

/** Escribe dónde voy. Sin `await`: si no hay red se encola. */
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

/** He salido del Modo Objetivo: dejo de contar como «comprando», pero conservo el reparto. */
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

/** La compra ha terminado: se borra mi sesión (y con ella el reparto). */
export function endPresence(hid: string, uid: string): void {
  fireAndForget(deleteDoc(sessionRef(hid, uid)), 'tu posición en la compra', GONE)
}

/** Reparte secciones a quien está comprando (cualquier miembro puede; solo cambia el reparto). */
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
