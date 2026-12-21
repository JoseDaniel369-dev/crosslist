/**
 * Orden de recorrido: por la posición de la sección en el orden de la tienda y, dentro de la
 * sección, por la posición aprendida (`learning.ts`) y, si no la hay, por orden de alta.
 */
import type { Item, SectionId } from './types'

export function sectionIndex(sectionId: SectionId, order: readonly SectionId[]): number {
  const i = order.indexOf(sectionId)
  return i === -1 ? order.length : i
}

/** Posición aprendida (0..1) de cada producto en el recorrido, por nombre normalizado. */
export type Ranks = Readonly<Record<string, number>>

type Routable = Pick<Item, 'sectionId' | 'addedAt'> & { normName?: string }

/**
 * Las secciones mandan (son las que el usuario ordena y las que enseña la tira). Dentro de una
 * sección, primero lo que ya se conoce del recorrido, por su posición aprendida, y después lo
 * demás por orden de alta. Así una posición aprendida de otra época no descoloca secciones.
 */
export function sortByRoute<T extends Routable>(
  items: readonly T[],
  order: readonly SectionId[],
  ranks?: Ranks,
): T[] {
  const rankOf = (it: T) => (ranks && it.normName ? ranks[it.normName] : undefined)
  return [...items].sort((a, b) => {
    const bySection = sectionIndex(a.sectionId, order) - sectionIndex(b.sectionId, order)
    if (bySection !== 0) return bySection
    const ra = rankOf(a)
    const rb = rankOf(b)
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb
    if (ra !== undefined && rb === undefined) return -1
    if (ra === undefined && rb !== undefined) return 1
    return a.addedAt - b.addedAt
  })
}

/**
 * Completa un orden de secciones guardado: quita las desconocidas y repetidas
 * y añade al final las que falten, para que ninguna sección quede sin sitio
 * si en el futuro se añaden nuevas.
 */
export function completeOrder(
  saved: readonly SectionId[],
  defaults: readonly SectionId[],
): SectionId[] {
  const known = new Set(defaults)
  const unique = saved.filter((id, i) => known.has(id) && saved.indexOf(id) === i)
  return [...unique, ...defaults.filter((id) => !unique.includes(id))]
}

export interface SectionGroup<T> {
  sectionId: SectionId
  items: T[]
}

/** Agrupa por sección en el orden del recorrido; las secciones vacías no salen. */
export function groupBySection<T extends Routable>(
  items: readonly T[],
  order: readonly SectionId[],
  ranks?: Ranks,
): SectionGroup<T>[] {
  const groups: SectionGroup<T>[] = []
  for (const item of sortByRoute(items, order, ranks)) {
    const last = groups.at(-1)
    if (last && last.sectionId === item.sectionId) last.items.push(item)
    else groups.push({ sectionId: item.sectionId, items: [item] })
  }
  return groups
}

/** Mueve el elemento de `from` a `to` (índices ya válidos) sin tocar el original. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

/** Índice al que llega una fila arrastrada `offset` px desde su posición, con filas de `rowHeight`. */
export function dragTargetIndex(from: number, offset: number, rowHeight: number, count: number) {
  if (rowHeight <= 0 || count === 0) return from
  return Math.min(Math.max(Math.round(from + offset / rowHeight), 0), count - 1)
}
