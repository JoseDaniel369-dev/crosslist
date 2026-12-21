/**
 * Spending estimates with the latest known prices of the active store. Only what has
 * a remembered price counts: the rest is flagged separately so nobody thinks the figure is exact.
 */
import { lineTotal } from './pricing'
import type { Item } from './types'

export interface Estimate {
  cents: number
  /** Products with a known price that go into the figure. */
  priced: number
  /** Pending products without a known price: they are left out. */
  unpriced: number
}

/** What is still pending will cost (the list before going; «lo que falta» during the trip). */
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

/** «~47 €»: an estimate does not need cents. */
export function formatEstimate(cents: number): string {
  return `~${wholeEuros.format(Math.round(cents / 100))}`
}
