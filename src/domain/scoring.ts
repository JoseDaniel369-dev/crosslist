/**
 * Puntuación de cada compra, de 0 a 100:
 *   sin olvidos 40 · ruta limpia 25 · tiempo frente a tu media 20 · presupuesto cumplido 15.
 *
 * - **Olvidos**: productos que seguían pendientes al terminar (ni en el carro ni «no hay»).
 * - **Ruta limpia**: veces que volviste a una sección que ya habías dejado atrás.
 * - **Tiempo**: tu ritmo (ms por producto) frente a la media de tus compras anteriores.
 * - **Presupuesto**: gastar lo que te propusiste.
 *
 * Lo que no se puede medir (sin presupuesto, sin compras anteriores con las que comparar) no suma
 * ni resta: su peso se reparte entre lo demás, así que una compra sin presupuesto puede llegar a 100.
 */
import { isBurst } from './learning'
import type { SectionId } from './types'

export const WEIGHTS = { forgetting: 40, route: 25, time: 20, budget: 15 } as const

/** Cada vuelta atrás a una sección ya pasada resta una cuarta parte de la nota de ruta. */
export const BACKTRACK_PENALTY = 0.25
/** Para comparar el ritmo con la media hacen falta al menos estas compras anteriores. */
export const MIN_HISTORY = 2
/** Cuántas compras anteriores entran en la media de ritmo. */
export const HISTORY_WINDOW = 10

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1)

/**
 * Vueltas atrás: cuántas veces el recorrido entra en una sección en la que ya había estado antes
 * (y que había dejado). Estar varios productos seguidos en la misma sección no cuenta.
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
  /** Cuándo entró cada producto al carro. */
  steps: readonly { at: number }[]
  /** Productos que no había. */
  missing: number
}

/**
 * Ritmo habitual: ms por producto, media de las últimas compras en las que se midió bien el
 * tiempo (con duración positiva y sin tachado en ráfaga). `null` si hay pocas para comparar.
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
  /** Productos de la compra: los que entraron, los que no había y los que se dejaron pendientes. */
  total: number
  forgotten: number
  backtracks: number
  /** Duración y productos resueltos, para el ritmo. `null` si no se pudo medir. */
  durationMs: number | null
  resolved: number
  /** Ritmo habitual de compras anteriores (`usualPace`). */
  usualMsPerItem: number | null
  /** ¿El tachado fue en ráfaga (no refleja el ritmo real)? */
  burst: boolean
  totalCents: number
  budgetCents: number | null
}

export interface ScoreBreakdown {
  /** 0–100, entero. */
  score: number
  /** Puntos (sobre el peso de cada parte, ya repartidos); `null` = no se midió. */
  forgetting: number
  route: number
  time: number | null
  budget: number | null
}

/** Fracción 0..1 de cada parte; `null` si no se puede medir. */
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

/** Una compra perfecta: sin olvidos, sin vueltas atrás y con buena nota. */
export function isPerfect(score: number, forgotten: number, backtracks: number): boolean {
  return forgotten === 0 && backtracks === 0 && score >= 80
}

export interface ScoreSegment {
  key: keyof typeof WEIGHTS
  label: string
  points: number
  /** Máximo de puntos de esta parte con las demás que se midieron. */
  max: number
}

const SEGMENT_LABELS: Record<keyof typeof WEIGHTS, string> = {
  forgetting: 'Sin olvidos',
  route: 'Ruta limpia',
  time: 'Tiempo frente a tu media',
  budget: 'Presupuesto',
}

/** Las partes medidas de la nota, con su máximo, para dibujarlas como tramos. */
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
