/**
 * Orden de recorrido: por la posición de la sección en el orden de la tienda y,
 * dentro de la sección, por orden de alta. (En F2 entra el rango aprendido.)
 */
import type { Item, SectionId } from './types'

export function sectionIndex(sectionId: SectionId, order: readonly SectionId[]): number {
  const i = order.indexOf(sectionId)
  return i === -1 ? order.length : i
}

export function sortByRoute<T extends Pick<Item, 'sectionId' | 'addedAt'>>(
  items: readonly T[],
  order: readonly SectionId[],
): T[] {
  return [...items].sort(
    (a, b) =>
      sectionIndex(a.sectionId, order) - sectionIndex(b.sectionId, order) || a.addedAt - b.addedAt,
  )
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
export function groupBySection<T extends Pick<Item, 'sectionId' | 'addedAt'>>(
  items: readonly T[],
  order: readonly SectionId[],
): SectionGroup<T>[] {
  const groups: SectionGroup<T>[] = []
  for (const item of sortByRoute(items, order)) {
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
