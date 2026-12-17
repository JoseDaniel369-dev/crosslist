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
