/**
 * Progreso de la compra: total, por sección y secciones completadas.
 * "Resuelto" = en el carro o "no hay": ya no queda nada que hacer con él en esta compra.
 */
import { sectionIndex } from './ordering'
import type { Item, SectionId } from './types'

export interface TripProgress {
  total: number
  inCart: number
  missing: number
  pending: number
  /** 0..1 de productos resueltos. */
  ratio: number
  complete: boolean
}

export function tripProgress(items: readonly Pick<Item, 'status'>[]): TripProgress {
  const total = items.length
  const inCart = items.filter((it) => it.status === 'cart').length
  const missing = items.filter((it) => it.status === 'missing').length
  const pending = total - inCart - missing
  return {
    total,
    inCart,
    missing,
    pending,
    ratio: total === 0 ? 0 : (inCart + missing) / total,
    complete: total > 0 && pending === 0,
  }
}

export type SectionState = 'done' | 'current' | 'upcoming'

export interface SectionProgress {
  sectionId: SectionId
  /** Posición en el recorrido de la tienda, empezando en 1 (código de la sección). */
  code: number
  total: number
  resolved: number
  state: SectionState
}

/** Una entrada por sección con productos, en orden de recorrido. */
export function sectionProgress(
  items: readonly Pick<Item, 'status' | 'sectionId'>[],
  order: readonly SectionId[],
  currentSectionId: SectionId | null,
): SectionProgress[] {
  const groups = new Map<SectionId, { total: number; resolved: number }>()
  for (const it of items) {
    const g = groups.get(it.sectionId) ?? { total: 0, resolved: 0 }
    g.total += 1
    if (it.status !== 'pending') g.resolved += 1
    groups.set(it.sectionId, g)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => sectionIndex(a, order) - sectionIndex(b, order))
    .map(([sectionId, g]) => ({
      sectionId,
      code: sectionIndex(sectionId, order) + 1,
      total: g.total,
      resolved: g.resolved,
      state:
        g.resolved === g.total ? 'done' : sectionId === currentSectionId ? 'current' : 'upcoming',
    }))
}
