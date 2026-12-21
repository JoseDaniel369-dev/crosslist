/**
 * Resumen de una compra terminada, tal como lo ve quien acaba de hacerla: tiempo, productos, total,
 * lo que no había y lo que ha cambiado de precio. Es un modelo de presentación; lo que se guarda
 * para siempre es `Trip` (ver `api/catalog.ts`).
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
  /** `null` si no se pudo medir (compra vacía de tiempo). */
  durationMs: number | null
  purchasedCount: number
  /** Nombres de lo que no había (vuelve a la lista para la próxima). */
  missing: string[]
  /** Unidades que faltaron en compras parciales («Yogur griego: faltan 2»). */
  shortfalls: { name: string; remaining: number }[]
  totalCents: number
  budgetCents: number | null
  budgetMet: boolean | null
  /** Subidas y bajadas respecto al último precio apuntado en esta tienda. */
  priceChanges: PriceChangeEntry[]
  /** Cuántos productos metió cada persona (para el marcador amistoso). */
  byPerson: { uid: string; count: number }[]
  /** Nombres de lo que se dejó pendiente al terminar. */
  forgotten: string[]
  backtracks: number
  /** `null` en modo zen. */
  score: ScoreBreakdown | null
  /** Logros desbloqueados con esta compra (ids). */
  achievements: string[]
  records: ('score' | 'fastest')[]
  /** Racha de semanas perfectas tras esta compra, si ha crecido. */
  streak: number | null
}

interface ReportInput {
  summary: TripSummary
  storeName: string
  /** Último precio unitario conocido por `normName` en la tienda, ANTES de cerrar esta compra. */
  lastPrices: Readonly<Record<string, number>>
  budgetCents: number | null
  /** Cuándo empezó la compra en este dispositivo, si se sabe. */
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
  // Primero lo que más ha cambiado, suba o baje.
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
