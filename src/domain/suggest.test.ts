import { describe, expect, it } from 'vitest'
import { suggest } from './suggest'
import type { ProductMemory } from './types'

const product = (
  over: Partial<ProductMemory> & Pick<ProductMemory, 'normName'>,
): ProductMemory => ({
  displayName: over.normName,
  sectionId: 'otros',
  timesBought: 1,
  lastBoughtAt: null,
  prices: {},
  rank: {},
  ...over,
})

const none = new Set<string>()
const names = (q: string, history: ProductMemory[] = [], onList = none) =>
  suggest(q, history, onList).map((s) => s.name)

describe('suggest', () => {
  it('without text it suggests nothing', () => {
    expect(names('')).toEqual([])
    expect(names('   ')).toEqual([])
  })

  it('completes from the dictionary by the start of the name', () => {
    const result = names('lech')
    expect(result).toContain('Leche')
    expect(result).toContain('Leche entera')
    expect(result.indexOf('Leche')).toBeLessThan(result.indexOf('Leche entera'))
  })

  it('ignores accents and case', () => {
    expect(names('PLATA')).toContain('Plátano')
    expect(names('cafe')).toContain('Café')
  })

  it('also finds by a word in the middle, after the ones that start with the text', () => {
    const result = names('avena')
    expect(result.length).toBeGreaterThan(1)
    expect(result[0]).toBe('Avena')
    expect(result).toContain('Leche de avena')
  })

  it('what the household already bought goes first, and the most frequent on top', () => {
    const history = [
      product({ normName: 'leche de coco', displayName: 'Leche de coco', timesBought: 2 }),
      product({ normName: 'leche de tigre', displayName: 'Leche de tigre', timesBought: 9 }),
    ]
    const result = suggest('leche', history, none)
    expect(result.slice(0, 2).map((s) => s.name)).toEqual(['Leche de tigre', 'Leche de coco'])
    expect(result[0]?.source).toBe('history')
  })

  it('the history beats the dictionary if it is the same product', () => {
    const history = [
      product({ normName: 'leche', displayName: 'Leche del pueblo', sectionId: 'despensa' }),
    ]
    const leche = suggest('leche', history, none).filter((s) => s.name.includes('Leche'))[0]
    expect(leche).toMatchObject({
      name: 'Leche del pueblo',
      source: 'history',
      sectionId: 'despensa',
    })
  })

  it('does not suggest what is already on the list', () => {
    expect(names('leche', [], new Set(['leche']))).not.toContain('Leche')
  })

  it('respects the limit and does not repeat', () => {
    const result = names('a')
    expect(result.length).toBeLessThanOrEqual(6)
    expect(new Set(result).size).toBe(result.length)
  })

  it('a text without matches gives an empty list', () => {
    expect(names('xyzzyq')).toEqual([])
  })

  it('returns the section to sort right away', () => {
    expect(suggest('detergente', [], none)[0]).toMatchObject({
      name: 'Detergente',
      sectionId: 'limpieza',
    })
  })
})
