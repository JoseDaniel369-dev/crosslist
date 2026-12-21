/** Presencia en vivo: quién está comprando ahora y por dónde va. */
import { getSection } from '../data/sections'
import type { SectionId } from './types'

/**
 * La presencia solo se escribe al cambiar de sección o de producto (no hay latido, para no gastar
 * la cuota gratuita), así que una sesión sin cambios en este tiempo se da por terminada.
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

/** ¿Está comprando ahora? Reciente, con productos y sin haber salido del Modo Objetivo. */
export function isShopping(session: Session, now: number): boolean {
  return (
    session.updatedAt !== null &&
    now - session.updatedAt <= PRESENCE_TTL_MS &&
    now - session.updatedAt >= -60_000 &&
    session.total > 0
  )
}

/** «Ana está en Lácteos · 5/12» (o «Ana está comprando · 5/12» si ya no hay sección). */
export function describePresence(name: string, session: Session): string {
  const where = session.currentSectionId
    ? `en ${getSection(session.currentSectionId).short}`
    : 'comprando'
  return `${name} está ${where} · ${session.done}/${session.total}`
}
