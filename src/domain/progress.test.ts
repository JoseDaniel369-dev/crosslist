import { describe, expect, it } from 'vitest'
import { sectionProgress, tripProgress } from './progress'
import { makeItem } from './testItems'
import type { SectionId } from './types'

const order: SectionId[] = ['frutas-verduras', 'panaderia', 'lacteos-huevos', 'congelados']

describe('tripProgress', () => {
  it('cuenta carro, no hay y pendientes', () => {
    const p = tripProgress([
      makeItem({ id: 'a', status: 'cart' }),
      makeItem({ id: 'b', status: 'missing' }),
      makeItem({ id: 'c' }),
      makeItem({ id: 'd' }),
    ])
    expect(p).toMatchObject({ total: 4, inCart: 1, missing: 1, pending: 2, ratio: 0.5 })
    expect(p.complete).toBe(false)
  })

  it('está completa cuando no queda nada pendiente', () => {
    expect(tripProgress([makeItem({ id: 'a', status: 'cart' })]).complete).toBe(true)
    expect(tripProgress([]).complete).toBe(false)
  })
})

describe('sectionProgress', () => {
  it('una entrada por sección con productos, en orden de recorrido y con su código', () => {
    const sections = sectionProgress(
      [
        makeItem({ id: 'helado', sectionId: 'congelados' }),
        makeItem({ id: 'tomate', sectionId: 'frutas-verduras', status: 'cart' }),
        makeItem({ id: 'leche', sectionId: 'lacteos-huevos', status: 'cart' }),
        makeItem({ id: 'huevos', sectionId: 'lacteos-huevos' }),
      ],
      order,
      'lacteos-huevos',
    )
    expect(sections).toEqual([
      { sectionId: 'frutas-verduras', code: 1, total: 1, resolved: 1, state: 'done' },
      { sectionId: 'lacteos-huevos', code: 3, total: 2, resolved: 1, state: 'current' },
      { sectionId: 'congelados', code: 4, total: 1, resolved: 0, state: 'upcoming' },
    ])
  })
})
