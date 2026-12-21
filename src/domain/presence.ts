/** Live presence: who is shopping right now and where they are. */
import { getSection } from '../data/sections'
import type { SectionId } from './types'

/**
 * Presence is only written when the section or the product changes (there is no heartbeat, to save
 * the free quota), so a session without changes for this long is considered finished.
 */
export const PRESENCE_TTL_MS = 30 * 60 * 1000

export interface Session {
  uid: string
  storeId: string
  currentSectionId: SectionId | null
  done: number
  total: number
  assignedSections: SectionId[]
  updatedAt: number | null
}

/** Shopping right now? Recent, with products and without having left target mode. */
export function isShopping(session: Session, now: number): boolean {
  return (
    session.updatedAt !== null &&
    now - session.updatedAt <= PRESENCE_TTL_MS &&
    now - session.updatedAt >= -60_000 &&
    session.total > 0
  )
}

/** «Ana está en Lácteos · 5/12» (or «Ana está comprando · 5/12» if there is no section anymore). */
export function describePresence(name: string, session: Session): string {
  const where = session.currentSectionId
    ? `en ${getSection(session.currentSectionId).short}`
    : 'comprando'
  return `${name} está ${where} · ${session.done}/${session.total}`
}
