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
  it('una compra con pausas reales no es una ráfaga', () => {
    expect(isBurst([at('a', 0), at('b', 30), at('c', 75), at('d', 120)])).toBe(false)
  })

  it('tachar todo seguido es una ráfaga', () => {
    expect(isBurst([at('a', 0), at('b', 1), at('c', 2), at('d', 3)])).toBe(true)
  })

  it('un par de saltos rápidos entre pausas largas no lo es', () => {
    expect(isBurst([at('a', 0), at('b', 1), at('c', 60), at('d', 120), at('e', 180)])).toBe(false)
  })
})

describe('canLearnFrom', () => {
  it('descarta compras de menos de 3 productos', () => {
    expect(canLearnFrom([at('a', 0), at('b', 60)])).toBe(false)
    expect(canLearnFrom([at('a', 0), at('b', 60), at('c', 120)])).toBe(true)
  })

  it('descarta el tachado en ráfaga', () => {
    expect(canLearnFrom([at('a', 0), at('b', 1), at('c', 2)])).toBe(false)
  })
})

describe('tripPositions', () => {
  it('reparte de 0 a 1 por orden de tachado, aunque lleguen desordenados', () => {
    const positions = tripPositions([at('c', 120), at('a', 0), at('b', 60)])
    expect(positions.get('a')).toBe(0)
    expect(positions.get('b')).toBe(0.5)
    expect(positions.get('c')).toBe(1)
  })

  it('con un solo producto es 0 y un repetido cuenta la primera vez', () => {
    expect(tripPositions([at('a', 0)]).get('a')).toBe(0)
    const positions = tripPositions([at('a', 0), at('b', 60), at('a', 120)])
    expect(positions.get('a')).toBe(0)
  })
})

describe('blendRank', () => {
  it('sin previo manda lo observado', () => {
    expect(blendRank(undefined, 0.8)).toBe(0.8)
  })

  it('mezcla con α = 0,4', () => {
    expect(blendRank(0.5, 1)).toBeCloseTo(0.4 * 1 + 0.6 * 0.5)
  })
})

describe('learnRanks', () => {
  it('aprende la primera vez y mezcla después', () => {
    const steps = [at('leche', 0), at('pan', 60), at('vino', 120)]
    const first = learnRanks(steps, {})
    expect(first).toEqual({ leche: 0, pan: 0.5, vino: 1 })
    const second = learnRanks([at('vino', 0), at('pan', 60), at('leche', 120)], first)
    expect(second.vino).toBeCloseTo(0.6) // 0,4·0 + 0,6·1
    expect(second.leche).toBeCloseTo(0.4) // 0,4·1 + 0,6·0
    expect(second.pan).toBeCloseTo(0.5)
  })

  it('no devuelve nada si la compra no sirve', () => {
    expect(learnRanks([at('a', 0), at('b', 60)], {})).toEqual({})
  })
})

describe('suggestSectionOrder', () => {
  const order = ['frutas-verduras', 'panaderia', 'lacteos-huevos', 'congelados', 'otros'] as const

  it('mantiene el orden si lo aprendido coincide', () => {
    const products = [
      { sectionId: 'frutas-verduras', rank: 0.1 },
      { sectionId: 'lacteos-huevos', rank: 0.6 },
    ] as const
    expect(suggestSectionOrder(order, products)).toEqual([...order])
  })

  it('reordena las secciones conocidas y no mueve las que no tienen datos', () => {
    const products = [
      { sectionId: 'lacteos-huevos', rank: 0.1 },
      { sectionId: 'lacteos-huevos', rank: 0.3 },
      { sectionId: 'frutas-verduras', rank: 0.8 },
      { sectionId: 'panaderia', rank: undefined },
    ] as const
    // frutas (0,8) y lácteos (0,2) intercambian sus huecos; panadería y el resto, quietos.
    expect(suggestSectionOrder(order, products)).toEqual([
      'lacteos-huevos',
      'panaderia',
      'frutas-verduras',
      'congelados',
      'otros',
    ])
  })

  it('sin datos devuelve el mismo orden', () => {
    expect(suggestSectionOrder(order, [])).toEqual([...order])
  })
})
