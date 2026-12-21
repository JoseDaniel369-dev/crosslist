import { describe, expect, it } from 'vitest'
import { MAX_NAME, MAX_UNIT, planAdd } from './addItems'
import { parseList } from './parseList'
import { makeItem } from './testItems'
import type { SectionId } from './types'

describe('planAdd', () => {
  it('creates the new products already sorted into sections', () => {
    const plan = planAdd([], parseList('2 leches\npan'))
    expect(plan.merges).toEqual([])
    expect(plan.creates).toEqual([
      {
        name: 'Leches',
        normName: 'leche',
        qty: 2,
        unit: null,
        note: null,
        sectionId: 'lacteos-huevos',
      },
      { name: 'Pan', normName: 'pan', qty: null, unit: null, note: null, sectionId: 'panaderia' },
    ])
  })

  it('if an identical pending one exists, adds up the quantity instead of duplicating', () => {
    const existing = [makeItem({ id: 'a', name: 'Leche', normName: 'leche', qty: 2 })]
    const plan = planAdd(existing, parseList('3 leches'))
    expect(plan.creates).toEqual([])
    expect(plan.merges).toEqual([{ id: 'a', name: 'Leche', qty: 5 }])
  })

  it('without a previous quantity it counts as one', () => {
    const existing = [makeItem({ id: 'a', name: 'Pan', normName: 'pan' })]
    expect(planAdd(existing, parseList('pan')).merges).toEqual([{ id: 'a', name: 'Pan', qty: 2 }])
  })

  it('with another unit it is another product', () => {
    const existing = [makeItem({ id: 'a', name: 'Tomates', normName: 'tomate', unit: '1 kg' })]
    const plan = planAdd(existing, parseList('tomates 2kg'))
    expect(plan.merges).toEqual([])
    expect(plan.creates).toHaveLength(1)
  })

  it('products already crossed off or not available do not count as duplicates', () => {
    const existing = [
      makeItem({ id: 'a', name: 'Leche', normName: 'leche', status: 'cart' }),
      makeItem({ id: 'b', name: 'Leche', normName: 'leche', status: 'missing' }),
    ]
    expect(planAdd(existing, parseList('leche')).creates).toHaveLength(1)
  })

  it('accumulates several additions to the same product in a single paste', () => {
    const existing = [makeItem({ id: 'a', name: 'Leche', normName: 'leche', qty: 1 })]
    const plan = planAdd(existing, [
      { name: 'Leche', qty: 2, unit: null },
      { name: 'Leches', qty: null, unit: null },
    ])
    expect(plan.merges).toEqual([{ id: 'a', name: 'Leche', qty: 4 }])
  })

  it('does not go above 99', () => {
    const existing = [makeItem({ id: 'a', name: 'Agua', normName: 'agua', qty: 98 })]
    expect(planAdd(existing, [{ name: 'Agua', qty: 50, unit: null }]).merges[0]?.qty).toBe(99)
  })

  it('uses the household memory to sort', () => {
    const memory = new Map<string, SectionId>([['leche', 'despensa']])
    expect(planAdd([], parseList('leche'), memory).creates[0]?.sectionId).toBe('despensa')
  })

  it('ignores entries without a useful name', () => {
    expect(planAdd([], [{ name: '2 kg', qty: null, unit: null }]).creates).toEqual([])
  })

  it('trims name and unit to the rules limits and bounds the quantity', () => {
    const plan = planAdd(
      [],
      [
        { name: 'x'.repeat(300), qty: 500, unit: 'u'.repeat(100) },
        { name: 'Pan', qty: 0, unit: null },
        { name: 'Sal', qty: 2.7, unit: null },
      ],
    )
    expect(plan.creates[0]?.name).toHaveLength(MAX_NAME)
    expect(plan.creates[0]?.normName.length).toBeLessThanOrEqual(MAX_NAME)
    expect(plan.creates[0]?.unit).toHaveLength(MAX_UNIT)
    expect(plan.creates[0]?.qty).toBe(99)
    expect(plan.creates[1]?.qty).toBe(1)
    expect(plan.creates[2]?.qty).toBe(2)
  })
})
