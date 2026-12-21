/**
 * Summary of a finished trip, as seen by whoever just did it: time, products, total,
 * what was not available and what changed price. It is a presentation model; what is saved
 * forever is `Trip` (see `api/catalog.ts`).
 */
import type { ScoreBreakdown } from './scoring'
import { metBudget } from './budget'
import { priceChange, type PriceChange } from './pricing'
import type { TripSummary } from './trip'

export interface PriceChangeEntry extends PriceChange {
  name: string
}

export interface TripReport {
  endedAt: number
  storeName: string
  /** `null` if it could not be measured (a trip with no time). */
  durationMs: number | null
  purchasedCount: number
  /** Names of what was not available (it goes back to the list for next time). */
  missing: string[]
  /** Units missing from partial purchases («Yogur griego: faltan 2»). */
  shortfalls: { name: string; remaining: number }[]
  totalCents: number
  budgetCents: number | null
  budgetMet: boolean | null
  /** Rises and drops compared with the last price noted at this store. */
  priceChanges: PriceChangeEntry[]
  /** How many products each person put in (for the friendly leaderboard). */
  byPerson: { uid: string; count: number }[]
  /** Names of what was left pending when finishing. */
  forgotten: string[]
  backtracks: number
  /** `null` in zen mode. */
  score: ScoreBreakdown | null
  /** Achievements unlocked with this trip (ids). */
  achievements: string[]
  records: ('score' | 'fastest')[]
  /** Streak of perfect weeks after this trip, if it grew. */
  streak: number | null
}

interface ReportInput {
  summary: TripSummary
  storeName: string
  /** Last known unit price by `normName` at the store, BEFORE closing this trip. */
  lastPrices: Readonly<Record<string, number>>
  budgetCents: number | null
  /** When the trip started on this device, if known. */
  startedAt: number | null
  forgotten?: string[]
  backtracks?: number
  score?: ScoreBreakdown | null
  achievements?: string[]
  records?: ('score' | 'fastest')[]
  streak?: number | null
}

export function buildReport({
  summary,
  storeName,
  lastPrices,
  budgetCents,
  startedAt,
  forgotten = [],
  backtracks = 0,
  score = null,
  achievements = [],
  records = [],
  streak = null,
}: ReportInput): TripReport {
  const start = startedAt !== null && startedAt <= summary.endedAt ? startedAt : summary.startedAt
  const duration = summary.endedAt - start

  const priceChanges: PriceChangeEntry[] = []
  for (const item of summary.purchased) {
    const change = priceChange(lastPrices[item.normName], item.priceCents)
    if (change) priceChanges.push({ ...change, name: item.name })
  }
  // What changed most goes first, up or down.
  priceChanges.sort((a, b) => Math.abs(b.diffCents) - Math.abs(a.diffCents))

  const counts = new Map<string, number>()
  for (const step of summary.sequence) {
    if (step.by) counts.set(step.by, (counts.get(step.by) ?? 0) + 1)
  }

  return {
    endedAt: summary.endedAt,
    storeName,
    durationMs: duration > 0 ? duration : null,
    purchasedCount: summary.purchased.length,
    missing: summary.notFound.map((it) => it.name),
    shortfalls: summary.partial.map((p) => ({ name: p.item.name, remaining: p.remaining })),
    totalCents: summary.totalCents,
    budgetCents,
    budgetMet: metBudget(summary.totalCents, budgetCents),
    priceChanges,
    byPerson: [...counts.entries()]
      .map(([uid, count]) => ({ uid, count }))
      .sort((a, b) => b.count - a.count),
    forgotten,
    backtracks,
    score,
    achievements,
    records,
    streak,
  }
}
