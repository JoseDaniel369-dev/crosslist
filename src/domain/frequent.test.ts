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
  it('ordena por veces compradas y a igualdad por la compra más reciente', () => {
    const list = frequentProducts(
      [product('pan', 5, 10), product('leche', 9, 1), product('huevos', 5, 20)],
      new Set(),
    )
    expect(list.map((p) => p.normName)).toEqual(['leche', 'huevos', 'pan'])
  })

  it('no ofrece lo comprado una sola vez ni lo que ya está en la lista', () => {
    const list = frequentProducts(
      [product('pan', 5), product('sal', 1), product('leche', 4)],
      new Set(['pan']),
    )
    expect(list.map((p) => p.normName)).toEqual(['leche'])
  })

  it('respeta el límite y conserva el nombre para mostrar', () => {
    const many = Array.from({ length: 20 }, (_, i) => product(`p${i}`, 3 + i))
    const list = frequentProducts(many, new Set(), 5)
    expect(list).toHaveLength(5)
    expect(list[0]).toEqual({ name: 'P19', normName: 'p19', timesBought: 22 })
  })
})
