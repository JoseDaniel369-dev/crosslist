/**
 * Route order: by the section's position in the store's order and, inside the
 * section, by the learned position (`learning.ts`) and, without one, by the order added.
 */
import type { Item, SectionId } from './types'

export function sectionIndex(sectionId: SectionId, order: readonly SectionId[]): number {
  const i = order.indexOf(sectionId)
  return i === -1 ? order.length : i
}

/** Learned position (0..1) of each product on the route, by normalized name. */
export type Ranks = Readonly<Record<string, number>>

type Routable = Pick<Item, 'sectionId' | 'addedAt'> & { normName?: string }

/**
 * Sections rule (they are what the user orders and what the strip shows). Inside a
 * section, first what is already known about the route, by its learned position, and then the
 * rest by order added. That way a learned position from another time does not shuffle sections.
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
 * Completes a saved section order: removes unknown and repeated ones
 * and appends the missing ones, so no section is left without a place
 * if new ones are added in the future.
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

/** Groups by section in route order; empty sections are left out. */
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

/** Moves the element from `from` to `to` (indexes already valid) without touching the original. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

/** Index a row dragged `offset` px from its position lands on, with rows of `rowHeight`. */
export function dragTargetIndex(from: number, offset: number, rowHeight: number, count: number) {
  if (rowHeight <= 0 || count === 0) return from
  return Math.min(Math.max(Math.round(from + offset / rowHeight), 0), count - 1)
}
