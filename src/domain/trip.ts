/**
 * Summary of a trip when finishing: what went into the cart and in what order, what was not
 * available, who took part and how much it cost. With this the trip is saved and the
 * household memory is updated (it is also what the route is learned from).
 */
import { cartTotal, unitsInCart, unitsMissing } from './pricing'
import type { Item, TripStep } from './types'

export interface TripSummary {
  startedAt: number
  endedAt: number
  participants: string[]
  /** What went into the cart, in the order it was crossed off. */
  sequence: TripStep[]
  /** normNames of what was not available. */
  missing: string[]
  totalCents: number
  /** Products that went into the cart (they leave the list). */
  purchased: Item[]
  /** Products that were not available (they go back to pending for the next trip). */
  notFound: Item[]
  /** Partial purchases: less than requested went in and what is missing goes back to the list. */
  partial: { item: Item; bought: number; remaining: number }[]
}

export function summarizeTrip(items: readonly Item[], now: number): TripSummary {
  const purchased = items
    .filter((it) => it.status === 'cart')
    .sort((a, b) => (a.checkedAt ?? 0) - (b.checkedAt ?? 0))
  const notFound = items.filter((it) => it.status === 'missing')
  const resolved = [...purchased, ...notFound]

  const times = resolved.map((it) => it.checkedAt).filter((t): t is number => t !== null)
  const participants = [...new Set(resolved.map((it) => it.checkedBy).filter(Boolean))] as string[]

  return {
    startedAt: times.length ? Math.min(...times) : now,
    endedAt: now,
    participants,
    sequence: purchased.map((it) => ({
      normName: it.normName,
      at: it.checkedAt ?? now,
      by: it.checkedBy ?? '',
    })),
    missing: notFound.map((it) => it.normName),
    totalCents: cartTotal(items),
    purchased,
    notFound,
    partial: purchased
      .filter((it) => unitsMissing(it) > 0)
      .map((item) => ({ item, bought: unitsInCart(item), remaining: unitsMissing(item) })),
  }
}

/**
 * Trip id derived from the products it closes. Two members finishing the same trip at
 * the same time compute the same id: the second batch collides with a trip already saved (trips are never
 * rewritten) and fails as a whole, so `timesBought` is not counted twice. Product ids are
 * unique and leave the list once bought, so a different trip never repeats an id.
 */
export function tripIdFor(items: readonly Pick<Item, 'id'>[]): string {
  const key = items
    .map((it) => it.id)
    .sort()
    .join(',')
  // cyrb53: a 53-bit hash with no dependencies; enough to tell apart the trips of one household.
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  const n = 4294967296 * (2097151 & h2) + (h1 >>> 0)
  return 'c' + n.toString(36)
}
