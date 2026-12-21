/**
 * Aprender el recorrido de cada tienda según el orden en que se mete cada producto al carro.
 *
 * Al terminar una compra, cada producto tiene una posición 0..1 (primero = 0, último = 1). La
 * posición aprendida de un producto es una media móvil exponencial (EMA, α = 0,4) de las que ha
 * tenido en cada compra: pesa más lo reciente pero un solo viaje raro no la descoloca.
 *
 * No se aprende de compras que no reflejan un recorrido: con menos de 3 productos no hay orden que
 * aprender, y si se tacharon casi todos de golpe (en ráfaga, desde la lista tras la compra) el orden
 * es el de la lista y no el del súper.
 */
import { sectionIndex } from './ordering'
import type { SectionId } from './types'

export const EMA_ALPHA = 0.4
export const MIN_STEPS = 3
/** Dos productos tachados con menos de 2 s de diferencia no pueden ser dos paradas distintas. */
export const BURST_GAP_MS = 2000

export interface RankStep {
  normName: string
  /** Epoch ms en que entró al carro. */
  at: number
}

/** Más de la mitad de los saltos entre productos son de menos de 2 s: se tachó en ráfaga. */
export function isBurst(steps: readonly Pick<RankStep, 'at'>[]): boolean {
  if (steps.length < 2) return false
  let quick = 0
  for (let i = 1; i < steps.length; i++) {
    if (Math.abs(steps[i]!.at - steps[i - 1]!.at) < BURST_GAP_MS) quick += 1
  }
  return quick > (steps.length - 1) / 2
}

/** ¿Vale esta compra para aprender? */
export function canLearnFrom(steps: readonly RankStep[]): boolean {
  return steps.length >= MIN_STEPS && !isBurst(steps)
}

/** Posición 0..1 de cada producto en esta compra (la primera vez que aparece, si se repite). */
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

/** Media móvil exponencial: sin valor previo manda lo observado. */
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
 * Posiciones aprendidas tras una compra: solo los productos de esta compra, ya mezcladas con las
 * previas. Vacío si la compra no sirve para aprender.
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
  /** Posición aprendida del producto, o `undefined` si aún no se conoce. */
  rank: number | undefined
}

/**
 * Orden de secciones que sugiere lo aprendido: las secciones con productos de posición conocida
 * se reordenan por su posición media y ocupan los mismos huecos que ya tenían; las demás no se
 * mueven. Devuelve el mismo orden si no hay nada que corregir.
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
