/**
 * Repartir la compra: cada persona se queda con unas secciones del recorrido y su cola se reduce a
 * ellas. El reparto es de secciones enteras y contiguas (cada uno recorre un tramo del súper sin
 * cruzarse con el otro), equilibradas por el número de productos pendientes.
 */
import { MAX_TRIP_MS } from './pace'
import type { Item, SectionId } from './types'

/** Reparte todas las secciones, en orden de recorrido, entre `people` personas. */
export function splitSections(
  items: readonly Pick<Item, 'sectionId' | 'status'>[],
  order: readonly SectionId[],
  people: number,
): SectionId[][] {
  const count = Math.max(Math.floor(people), 1)
  const pending = new Map<SectionId, number>()
  for (const it of items) {
    if (it.status === 'pending') pending.set(it.sectionId, (pending.get(it.sectionId) ?? 0) + 1)
  }
  const total = [...pending.values()].reduce((a, b) => a + b, 0)

  // Con menos secciones con productos que personas, solo se reparte entre quienes tengan algo.
  const withItems = order.filter((id) => (pending.get(id) ?? 0) > 0).length
  const groups = Math.max(Math.min(count, withItems), 1)
  const result: SectionId[][] = Array.from({ length: groups }, () => [])

  let group = 0
  let accumulated = 0
  for (const id of order) {
    const weight = pending.get(id) ?? 0
    // Se pasa a la siguiente persona al alcanzar su parte (y solo si hay algo ya en su tramo).
    if (
      group < groups - 1 &&
      result[group]!.length > 0 &&
      accumulated >= (total * (group + 1)) / groups &&
      weight > 0
    ) {
      group += 1
    }
    result[group]!.push(id)
    accumulated += weight
  }
  return result
}

/** Los productos que me tocan: con reparto, solo los de mis secciones; sin él, todos. */
export function inAssignment<T extends Pick<Item, 'sectionId'>>(
  items: readonly T[],
  assigned: readonly SectionId[],
): T[] {
  if (assigned.length === 0) return [...items]
  const mine = new Set(assigned)
  return items.filter((it) => mine.has(it.sectionId))
}

/** Un reparto de hace más de lo que dura una compra es de otro día: no se aplica. */
export function assignmentIsLive(updatedAt: number | null, now: number): boolean {
  return updatedAt !== null && now - updatedAt >= 0 && now - updatedAt <= MAX_TRIP_MS
}
