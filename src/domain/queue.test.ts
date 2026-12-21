import { describe, expect, it } from 'vitest'
import { sortByRoute } from './ordering'
import { currentTarget, pendingQueue, skip, upcoming } from './queue'
import { makeItem } from './testItems'
import type { SectionId } from './types'

const order: SectionId[] = ['frutas-verduras', 'lacteos-huevos', 'congelados']

const items = sortByRoute(
  [
    makeItem({ id: 'helado', sectionId: 'congelados', addedAt: 1 }),
    makeItem({ id: 'leche', sectionId: 'lacteos-huevos', addedAt: 2 }),
    makeItem({ id: 'tomate', sectionId: 'frutas-verduras', addedAt: 3 }),
    makeItem({ id: 'huevos', sectionId: 'lacteos-huevos', addedAt: 4 }),
    makeItem({ id: 'jabón', sectionId: 'higiene', addedAt: 5 }),
  ],
  order,
)

const ids = (list: { id: string }[]) => list.map((it) => it.id)

describe('sortByRoute', () => {
  it('sorts by section according to the store and, inside it, by order added', () => {
    expect(ids(items)).toEqual(['tomate', 'leche', 'huevos', 'helado', 'jabón'])
  })
})

describe('target mode queue', () => {
  it('only includes pending products', () => {
    const withCart = items.map((it) =>
      it.id === 'leche' ? { ...it, status: 'cart' as const } : it,
    )
    expect(ids(pendingQueue(withCart, []))).toEqual(['tomate', 'huevos', 'helado', 'jabón'])
  })

  it('sends the skipped ones to the end in the order they were skipped', () => {
    const skipped = skip(skip([], 'leche'), 'tomate')
    expect(ids(pendingQueue(items, skipped))).toEqual([
      'huevos',
      'helado',
      'jabón',
      'leche',
      'tomate',
    ])
  })

  it('skipping the same product twice sends it to the end again', () => {
    expect(skip(['a', 'b'], 'a')).toEqual(['b', 'a'])
  })

  it('the target is the first in the queue, or the focused one ("lo tengo delante")', () => {
    const queue = pendingQueue(items, [])
    expect(currentTarget(queue, null)?.id).toBe('tomate')
    expect(currentTarget(queue, 'helado')?.id).toBe('helado')
    expect(currentTarget(queue, 'ya-no-existe')?.id).toBe('tomate')
    expect(currentTarget([], null)).toBeNull()
  })

  it('the next ones exclude the current target without reordering', () => {
    const queue = pendingQueue(items, [])
    const target = currentTarget(queue, 'helado')
    expect(ids(upcoming(queue, target, 3))).toEqual(['tomate', 'leche', 'huevos'])
  })
})
