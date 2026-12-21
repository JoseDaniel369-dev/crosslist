/**
 * Splitting the trip: each person takes some sections of the route and their queue shrinks to
 * them. The split is made of whole, contiguous sections (each one walks a stretch of the store without
 * crossing the other), balanced by the number of pending products.
 */
import { MAX_TRIP_MS } from './pace'
import type { Item, SectionId } from './types'

/** Splits every section, in route order, between `people` people. */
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

  // With fewer sections with products than people, only split among whoever gets something.
  const withItems = order.filter((id) => (pending.get(id) ?? 0) > 0).length
  const groups = Math.max(Math.min(count, withItems), 1)
  const result: SectionId[][] = Array.from({ length: groups }, () => [])

  let group = 0
  let accumulated = 0
  for (const id of order) {
    const weight = pending.get(id) ?? 0
    // Move to the next person when their share is reached (and only if their stretch already has something).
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

/** The products that are mine: with a split, only those in my sections; without one, all of them. */
export function inAssignment<T extends Pick<Item, 'sectionId'>>(
  items: readonly T[],
  assigned: readonly SectionId[],
): T[] {
  if (assigned.length === 0) return [...items]
  const mine = new Set(assigned)
  return items.filter((it) => mine.has(it.sectionId))
}

/** A split older than a trip lasts is from another day: it is not applied. */
export function assignmentIsLive(updatedAt: number | null, now: number): boolean {
  return updatedAt !== null && now - updatedAt >= 0 && now - updatedAt <= MAX_TRIP_MS
}
