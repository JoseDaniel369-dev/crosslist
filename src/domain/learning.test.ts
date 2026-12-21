import { describe, expect, it } from 'vitest'
import {
  blendRank,
  canLearnFrom,
  isBurst,
  learnRanks,
  suggestSectionOrder,
  tripPositions,
} from './learning'

const at = (normName: string, seconds: number) => ({ normName, at: seconds * 1000 })

describe('isBurst', () => {
  it('a trip with real pauses is not a burst', () => {
    expect(isBurst([at('a', 0), at('b', 30), at('c', 75), at('d', 120)])).toBe(false)
  })

  it('crossing everything off in a row is a burst', () => {
    expect(isBurst([at('a', 0), at('b', 1), at('c', 2), at('d', 3)])).toBe(true)
  })

  it('a couple of quick jumps between long pauses is not', () => {
    expect(isBurst([at('a', 0), at('b', 1), at('c', 60), at('d', 120), at('e', 180)])).toBe(false)
  })
})

describe('canLearnFrom', () => {
  it('discards trips with fewer than 3 products', () => {
    expect(canLearnFrom([at('a', 0), at('b', 60)])).toBe(false)
    expect(canLearnFrom([at('a', 0), at('b', 60), at('c', 120)])).toBe(true)
  })

  it('ignores burst crossing off', () => {
    expect(canLearnFrom([at('a', 0), at('b', 1), at('c', 2)])).toBe(false)
  })
})

describe('tripPositions', () => {
  it('spreads from 0 to 1 by cross-off order, even if they arrive out of order', () => {
    const positions = tripPositions([at('c', 120), at('a', 0), at('b', 60)])
    expect(positions.get('a')).toBe(0)
    expect(positions.get('b')).toBe(0.5)
    expect(positions.get('c')).toBe(1)
  })

  it('with a single product it is 0 and a repeated one counts the first time', () => {
    expect(tripPositions([at('a', 0)]).get('a')).toBe(0)
    const positions = tripPositions([at('a', 0), at('b', 60), at('a', 120)])
    expect(positions.get('a')).toBe(0)
  })
})

describe('blendRank', () => {
  it('without a previous value the observation rules', () => {
    expect(blendRank(undefined, 0.8)).toBe(0.8)
  })

  it('blends with α = 0.4', () => {
    expect(blendRank(0.5, 1)).toBeCloseTo(0.4 * 1 + 0.6 * 0.5)
  })
})

describe('learnRanks', () => {
  it('learns the first time and blends afterwards', () => {
    const steps = [at('leche', 0), at('pan', 60), at('vino', 120)]
    const first = learnRanks(steps, {})
    expect(first).toEqual({ leche: 0, pan: 0.5, vino: 1 })
    const second = learnRanks([at('vino', 0), at('pan', 60), at('leche', 120)], first)
    expect(second.vino).toBeCloseTo(0.6) // 0,4·0 + 0,6·1
    expect(second.leche).toBeCloseTo(0.4) // 0,4·1 + 0,6·0
    expect(second.pan).toBeCloseTo(0.5)
  })

  it('returns nothing if the trip is not usable', () => {
    expect(learnRanks([at('a', 0), at('b', 60)], {})).toEqual({})
  })
})

describe('suggestSectionOrder', () => {
  const order = ['frutas-verduras', 'panaderia', 'lacteos-huevos', 'congelados', 'otros'] as const

  it('keeps the order if what was learned agrees', () => {
    const products = [
      { sectionId: 'frutas-verduras', rank: 0.1 },
      { sectionId: 'lacteos-huevos', rank: 0.6 },
    ] as const
    expect(suggestSectionOrder(order, products)).toEqual([...order])
  })

  it('reorders the known sections and does not move the ones without data', () => {
    const products = [
      { sectionId: 'lacteos-huevos', rank: 0.1 },
      { sectionId: 'lacteos-huevos', rank: 0.3 },
      { sectionId: 'frutas-verduras', rank: 0.8 },
      { sectionId: 'panaderia', rank: undefined },
    ] as const
    // fruit (0.8) and dairy (0.2) swap their slots; bakery and the rest stay put.
    expect(suggestSectionOrder(order, products)).toEqual([
      'lacteos-huevos',
      'panaderia',
      'frutas-verduras',
      'congelados',
      'otros',
    ])
  })

  it('without data returns the same order', () => {
    expect(suggestSectionOrder(order, [])).toEqual([...order])
  })
})
