/**
 * Estimaciones de gasto con los últimos precios conocidos de la tienda activa. Solo cuenta lo que
 * tiene precio recordado: lo demás se avisa aparte para que nadie crea que la cifra es exacta.
 */
import { lineTotal } from './pricing'
import type { Item } from './types'

export interface Estimate {
  cents: number
  /** Productos con precio conocido que entran en la cifra. */
  priced: number
  /** Productos pendientes sin precio conocido: no entran. */
  unpriced: number
}

/** Lo que costará lo que aún está pendiente (la lista antes de ir; «lo que falta» durante la compra). */
export function estimatePending(
  items: readonly Pick<Item, 'status' | 'normName' | 'qty'>[],
  prices: Readonly<Record<string, number>>,
): Estimate {
  const estimate: Estimate = { cents: 0, priced: 0, unpriced: 0 }
  for (const it of items) {
    if (it.status !== 'pending') continue
    const price = prices[it.normName]
    if (price === undefined) estimate.unpriced += 1
    else {
      estimate.cents += lineTotal(price, it.qty)
      estimate.priced += 1
    }
  }
  return estimate
}

const wholeEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

/** «~47 €»: una estimación no necesita céntimos. */
export function formatEstimate(cents: number): string {
  return `~${wholeEuros.format(Math.round(cents / 100))}`
}
