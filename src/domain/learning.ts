/**
 * Learn each store's route from the order in which each product goes into the cart.
 *
 * When a trip finishes, each product has a 0..1 position (first = 0, last = 1). The
 * learned position of a product is an exponential moving average (EMA, α = 0.4) of the ones it
 * had on each trip: recent ones weigh more, but a single odd trip does not throw it off.
 *
 * Nothing is learned from trips that do not reflect a route: with fewer than 3 products there is no order to
 * learn, and if almost everything was crossed off at once (in a burst, from the list after the trip) the order
 * is the list's and not the store's.
 */
import { sectionIndex } from './ordering'
import type { SectionId } from './types'

export const EMA_ALPHA = 0.4
export const MIN_STEPS = 3
/** Two products crossed off less than 2 s apart cannot be two different stops. */
export const BURST_GAP_MS = 2000

export interface RankStep {
  normName: string
  /** Epoch ms when it went into the cart. */
  at: number
}

/** More than half of the jumps between products are under 2 s: it was crossed off in a burst. */
export function isBurst(steps: readonly Pick<RankStep, 'at'>[]): boolean {
  if (steps.length < 2) return false
  let quick = 0
  for (let i = 1; i < steps.length; i++) {
    if (Math.abs(steps[i]!.at - steps[i - 1]!.at) < BURST_GAP_MS) quick += 1
  }
  return quick > (steps.length - 1) / 2
}

/** Is this trip usable for learning? */
export function canLearnFrom(steps: readonly RankStep[]): boolean {
  return steps.length >= MIN_STEPS && !isBurst(steps)
}

/** 0..1 position of each product on this trip (the first time it appears, if repeated). */
export function tripPositions(steps: readonly RankStep[]): Map<string, number> {
  const ordered = [...steps].sort((a, b) => a.at - b.at)
  const positions = new Map<string, number>()
  const last = ordered.length - 1
  ordered.forEach((step, i) => {
    if (step.normName && !positions.has(step.normName)) {
      positions.set(step.normName, last === 0 ? 0 : i / last)
    }
  })
  return positions
}

/** Exponential moving average: without a previous value the observation rules. */
export function blendRank(
  previous: number | undefined,
  observed: number,
  alpha = EMA_ALPHA,
): number {
  if (previous === undefined) return observed
  return alpha * observed + (1 - alpha) * previous
}

const round = (n: number) => Math.round(n * 1000) / 1000

/**
 * Learned positions after a trip: only the products of this trip, already blended with the
 * previous ones. Empty if the trip is not usable for learning.
 */
export function learnRanks(
  steps: readonly RankStep[],
  previous: Readonly<Record<string, number | undefined>>,
): Record<string, number> {
  if (!canLearnFrom(steps)) return {}
  const learned: Record<string, number> = {}
  for (const [normName, position] of tripPositions(steps)) {
    learned[normName] = round(blendRank(previous[normName], position))
  }
  return learned
}

export interface RankedSection {
  sectionId: SectionId
  /** Learned position of the product, or `undefined` if it is not known yet. */
  rank: number | undefined
}

/**
 * Section order suggested by what was learned: sections with products of known position
 * are reordered by their average position and take the same slots they already had; the rest do not
 * move. Returns the same order if there is nothing to correct.
 */
export function suggestSectionOrder(
  order: readonly SectionId[],
  products: readonly RankedSection[],
): SectionId[] {
  const sums = new Map<SectionId, { total: number; count: number }>()
  for (const p of products) {
    if (p.rank === undefined) continue
    const entry = sums.get(p.sectionId) ?? { total: 0, count: 0 }
    entry.total += p.rank
    entry.count += 1
    sums.set(p.sectionId, entry)
  }
  const known = order.filter((id) => sums.has(id))
  const byMean = [...known].sort(
    (a, b) =>
      sums.get(a)!.total / sums.get(a)!.count - sums.get(b)!.total / sums.get(b)!.count ||
      sectionIndex(a, order) - sectionIndex(b, order),
  )
  let next = 0
  return order.map((id) => (sums.has(id) ? byMean[next++]! : id))
}
