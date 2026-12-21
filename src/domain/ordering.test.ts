import { describe, expect, it } from 'vitest'
import {
  completeOrder,
  dragTargetIndex,
  groupBySection,
  moveItem,
  sectionIndex,
  sortByRoute,
} from './ordering'
import type { SectionId } from './types'

const DEFAULTS: SectionId[] = ['frutas-verduras', 'panaderia', 'congelados', 'otros']

describe('sortByRoute', () => {
  it('sorts by the section on the route and, inside it, by the order added', () => {
    const sorted = sortByRoute(
      [
        { sectionId: 'congelados', addedAt: 1 },
        { sectionId: 'panaderia', addedAt: 3 },
        { sectionId: 'panaderia', addedAt: 2 },
      ] as const,
      DEFAULTS,
    )
    expect(sorted.map((s) => `${s.sectionId}${s.addedAt}`)).toEqual([
      'panaderia2',
      'panaderia3',
      'congelados1',
    ])
  })

  it('a section outside the order goes last', () => {
    expect(sectionIndex('bebidas', DEFAULTS)).toBe(DEFAULTS.length)
  })
})

describe('completeOrder', () => {
  it('respects the saved order and appends what is missing', () => {
    expect(completeOrder(['congelados', 'frutas-verduras'], DEFAULTS)).toEqual([
      'congelados',
      'frutas-verduras',
      'panaderia',
      'otros',
    ])
  })

  it('removes repeated and unknown ones', () => {
    expect(
      completeOrder(['otros', 'otros', 'inventada' as SectionId, 'panaderia'], DEFAULTS),
    ).toEqual(['otros', 'panaderia', 'frutas-verduras', 'congelados'])
  })

  it('an empty order gives the default order', () => {
    expect(completeOrder([], DEFAULTS)).toEqual(DEFAULTS)
  })
})

describe('groupBySection', () => {
  const at = (id: string, sectionId: SectionId, addedAt: number) => ({ id, sectionId, addedAt })

  it('groups in route order and by order added inside each section', () => {
    const groups = groupBySection(
      [at('a', 'panaderia', 3), at('b', 'frutas-verduras', 2), at('c', 'panaderia', 1)],
      DEFAULTS,
    )
    expect(groups.map((g) => [g.sectionId, g.items.map((i) => i.id)])).toEqual([
      ['frutas-verduras', ['b']],
      ['panaderia', ['c', 'a']],
    ])
  })

  it('returns no empty sections and accepts an empty list', () => {
    expect(groupBySection([], DEFAULTS)).toEqual([])
  })

  it('a section outside the order goes at the end', () => {
    const groups = groupBySection([at('a', 'bebidas', 1), at('b', 'panaderia', 2)], DEFAULTS)
    expect(groups.map((g) => g.sectionId)).toEqual(['panaderia', 'bebidas'])
  })
})

describe('moveItem', () => {
  it('moves forwards and backwards without mutating the original', () => {
    const list = ['a', 'b', 'c', 'd']
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
    expect(list).toEqual(['a', 'b', 'c', 'd'])
  })

  it('ignores null or out-of-range moves', () => {
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], -1, 0)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })
})

describe('dragTargetIndex', () => {
  it('rounds to the nearest slot and stays inside the list', () => {
    expect(dragTargetIndex(2, 0, 60, 12)).toBe(2)
    expect(dragTargetIndex(2, 31, 60, 12)).toBe(3)
    expect(dragTargetIndex(2, 29, 60, 12)).toBe(2)
    expect(dragTargetIndex(2, -95, 60, 12)).toBe(0)
    expect(dragTargetIndex(10, 400, 60, 12)).toBe(11)
  })

  it('with invalid data it does not move', () => {
    expect(dragTargetIndex(3, 100, 0, 12)).toBe(3)
    expect(dragTargetIndex(0, 100, 60, 0)).toBe(0)
  })
})

describe('sortByRoute with a learned position', () => {
  const order = ['frutas-verduras', 'lacteos-huevos'] as const
  const mk = (id: string, sectionId: 'frutas-verduras' | 'lacteos-huevos', addedAt: number) => ({
    id,
    normName: id,
    sectionId,
    addedAt,
  })

  it('inside the section the learned position rules and new products go after, by order added', () => {
    const items = [
      mk('nuevo', 'frutas-verduras', 1),
      mk('b', 'frutas-verduras', 2),
      mk('a', 'frutas-verduras', 3),
    ]
    const sorted = sortByRoute(items, order, { a: 0.1, b: 0.4 })
    expect(sorted.map((i) => i.id)).toEqual(['a', 'b', 'nuevo'])
  })

  it('sections still rule even if the learned position says otherwise', () => {
    const items = [mk('leche', 'lacteos-huevos', 1), mk('manzana', 'frutas-verduras', 2)]
    const sorted = sortByRoute(items, order, { leche: 0.05, manzana: 0.9 })
    expect(sorted.map((i) => i.id)).toEqual(['manzana', 'leche'])
  })

  it('without learned positions it behaves as before', () => {
    const items = [mk('b', 'frutas-verduras', 5), mk('a', 'frutas-verduras', 1)]
    expect(sortByRoute(items, order).map((i) => i.id)).toEqual(['a', 'b'])
  })
})
