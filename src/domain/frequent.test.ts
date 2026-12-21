import { describe, expect, it } from 'vitest'
import { frequentProducts } from './frequent'
import type { ProductMemory } from './types'

const product = (
  normName: string,
  timesBought: number,
  lastBoughtAt: number | null = null,
): ProductMemory => ({
  normName,
  displayName: normName.toUpperCase(),
  sectionId: 'otros',
  timesBought,
  lastBoughtAt,
  prices: {},
  rank: {},
})

describe('frequentProducts', () => {
  it('sorts by times bought and, on a tie, by the most recent purchase', () => {
    const list = frequentProducts(
      [product('pan', 5, 10), product('leche', 9, 1), product('huevos', 5, 20)],
      new Set(),
    )
    expect(list.map((p) => p.normName)).toEqual(['leche', 'huevos', 'pan'])
  })

  it('does not offer what was bought only once or what is already on the list', () => {
    const list = frequentProducts(
      [product('pan', 5), product('sal', 1), product('leche', 4)],
      new Set(['pan']),
    )
    expect(list.map((p) => p.normName)).toEqual(['leche'])
  })

  it('respects the limit and keeps the display name', () => {
    const many = Array.from({ length: 20 }, (_, i) => product(`p${i}`, 3 + i))
    const list = frequentProducts(many, new Set(), 5)
    expect(list).toHaveLength(5)
    expect(list[0]).toEqual({ name: 'P19', normName: 'p19', timesBought: 22 })
  })
})
