/** «Lo de siempre»: the products the household has bought most often and that are not on the list already. */
import type { ProductMemory } from './types'

export interface FrequentProduct {
  name: string
  normName: string
  timesBought: number
}

/** Bought at least twice: once is not a habit. */
export const MIN_TIMES = 2

export function frequentProducts(
  products: Iterable<ProductMemory>,
  onList: ReadonlySet<string>,
  limit = 12,
): FrequentProduct[] {
  return [...products]
    .filter((p) => p.timesBought >= MIN_TIMES && !onList.has(p.normName))
    .sort(
      (a, b) =>
        b.timesBought - a.timesBought ||
        (b.lastBoughtAt ?? 0) - (a.lastBoughtAt ?? 0) ||
        a.displayName.localeCompare(b.displayName, 'es'),
    )
    .slice(0, limit)
    .map((p) => ({ name: p.displayName, normName: p.normName, timesBought: p.timesBought }))
}
