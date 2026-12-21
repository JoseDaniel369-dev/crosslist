/**
 * Score of each trip, from 0 to 100:
 *   nothing forgotten 40 · clean route 25 · time against your average 20 · budget met 15.
 *
 * - **Forgotten**: products still pending when finishing (neither in the cart nor «no hay»).
 * - **Clean route**: times you went back to a section you had already left behind.
 * - **Time**: your pace (ms per product) compared with the average of your previous trips.
 * - **Budget**: spending what you set out to spend.
 *
 * What cannot be measured (no budget, no previous trips to compare with) neither adds
 * nor takes off: its weight is spread over the rest, so a trip without a budget can reach 100.
 */
import { isBurst } from './learning'
import type { SectionId } from './types'

export const WEIGHTS = { forgetting: 40, route: 25, time: 20, budget: 15 } as const

/** Each return to a section already passed takes off a quarter of the route score. */
export const BACKTRACK_PENALTY = 0.25
/** At least this many previous trips are needed to compare the pace with the average. */
export const MIN_HISTORY = 2
/** How many previous trips go into the pace average. */
export const HISTORY_WINDOW = 10

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1)

/**
 * Returns: how many times the route enters a section it had already been in before
 * (and had left). Several products in a row in the same section do not count.
 */
export function countBacktracks(sections: readonly SectionId[]): number {
  const seen = new Set<SectionId>()
  let current: SectionId | null = null
  let backtracks = 0
  for (const section of sections) {
    if (section === current) continue
    if (seen.has(section)) backtracks += 1
    seen.add(section)
    current = section
  }
  return backtracks
}

export interface PastTrip {
  startedAt: number
  endedAt: number
  /** When each product went into the cart. */
  steps: readonly { at: number }[]
  /** Products that were not available. */
  missing: number
}

/**
 * Usual pace: ms per product, average of the last trips where the time was measured
 * properly (positive duration and no burst of cross-offs). `null` if there are too few to compare.
 */
export function usualPace(trips: readonly PastTrip[]): number | null {
  const paces: number[] = []
  for (const t of trips) {
    const done = t.steps.length + t.missing
    const duration = t.endedAt - t.startedAt
    if (done < 3 || duration <= 0 || isBurst(t.steps)) continue
    paces.push(duration / done)
    if (paces.length >= HISTORY_WINDOW) break
  }
  if (paces.length < MIN_HISTORY) return null
  return paces.reduce((a, b) => a + b, 0) / paces.length
}

export interface ScoreInput {
  /** Products of the trip: the ones that went in, the ones not available and the ones left pending. */
  total: number
  forgotten: number
  backtracks: number
  /** Duration and resolved products, for the pace. `null` if it could not be measured. */
  durationMs: number | null
  resolved: number
  /** Usual pace from previous trips (`usualPace`). */
  usualMsPerItem: number | null
  /** Was the crossing off a burst (not reflecting the real pace)? */
  burst: boolean
  totalCents: number
  budgetCents: number | null
}

export interface ScoreBreakdown {
  /** 0–100, entero. */
  score: number
  /** Points (over the weight of each part, already spread); `null` = not measured. */
  forgetting: number
  route: number
  time: number | null
  budget: number | null
}

/** 0..1 fraction of each part; `null` if it cannot be measured. */
export function scoreParts(input: ScoreInput) {
  const forgetting = input.total <= 0 ? 1 : clamp01(1 - input.forgotten / input.total)
  const route = clamp01(1 - input.backtracks * BACKTRACK_PENALTY)

  let time: number | null = null
  if (
    !input.burst &&
    input.durationMs !== null &&
    input.durationMs > 0 &&
    input.resolved >= 3 &&
    input.usualMsPerItem !== null &&
    input.usualMsPerItem > 0
  ) {
    const pace = input.durationMs / input.resolved
    time = clamp01(input.usualMsPerItem / pace)
  }

  let budget: number | null = null
  if (input.budgetCents != null && input.budgetCents > 0) {
    const over = Math.max(input.totalCents - input.budgetCents, 0)
    budget = clamp01(1 - (2 * over) / input.budgetCents)
  }
  return { forgetting, route, time, budget }
}

export function scoreTrip(input: ScoreInput): ScoreBreakdown {
  const parts = scoreParts(input)
  const available = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).filter(
    (k) => parts[k] !== null,
  )
  const weightSum = available.reduce((sum, k) => sum + WEIGHTS[k], 0)
  const points = (k: keyof typeof WEIGHTS) =>
    parts[k] === null ? null : Math.round(((parts[k] * WEIGHTS[k]) / weightSum) * 100)
  const score = Math.round(
    available.reduce((sum, k) => sum + (parts[k]! * WEIGHTS[k]) / weightSum, 0) * 100,
  )
  return {
    score: Math.min(Math.max(score, 0), 100),
    forgetting: points('forgetting')!,
    route: points('route')!,
    time: points('time'),
    budget: points('budget'),
  }
}

/** A perfect trip: nothing forgotten, no returns and a good score. */
export function isPerfect(score: number, forgotten: number, backtracks: number): boolean {
  return forgotten === 0 && backtracks === 0 && score >= 80
}

export interface ScoreSegment {
  key: keyof typeof WEIGHTS
  label: string
  points: number
  /** Maximum points of this part given the other parts that were measured. */
  max: number
}

const SEGMENT_LABELS: Record<keyof typeof WEIGHTS, string> = {
  forgetting: 'Sin olvidos',
  route: 'Ruta limpia',
  time: 'Tiempo frente a tu media',
  budget: 'Presupuesto',
}

/** The measured parts of the score, with their maximum, to draw them as segments. */
export function scoreSegments(score: ScoreBreakdown): ScoreSegment[] {
  const parts = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).filter((k) => score[k] !== null)
  const weightSum = parts.reduce((sum, k) => sum + WEIGHTS[k], 0)
  return parts.map((key) => ({
    key,
    label: SEGMENT_LABELS[key],
    points: score[key]!,
    max: Math.round((WEIGHTS[key] / weightSum) * 100),
  }))
}
