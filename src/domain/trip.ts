/**
 * Resumen de una compra al terminar: qué entró al carro y en qué orden, qué no
 * había, quién participó y cuánto costó. Con esto se guarda la compra y se
 * actualiza la memoria del hogar (F2 lo usará también para aprender el recorrido).
 */
import { cartTotal } from './pricing'
import type { Item, TripStep } from './types'

export interface TripSummary {
  startedAt: number
  endedAt: number
  participants: string[]
  /** Lo que entró al carro, en el orden en que se tachó. */
  sequence: TripStep[]
  /** normNames de lo que no había. */
  missing: string[]
  totalCents: number
  /** Productos que entraron al carro (salen de la lista). */
  purchased: Item[]
  /** Productos que no había (vuelven a pendientes para la próxima compra). */
  notFound: Item[]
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
  }
}
