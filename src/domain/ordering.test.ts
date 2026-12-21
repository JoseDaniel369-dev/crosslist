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
  it('ordena por la sección en el recorrido y, dentro, por orden de alta', () => {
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

  it('una sección fuera del orden va la última', () => {
    expect(sectionIndex('bebidas', DEFAULTS)).toBe(DEFAULTS.length)
  })
})

describe('completeOrder', () => {
  it('respeta el orden guardado y añade al final lo que falta', () => {
    expect(completeOrder(['congelados', 'frutas-verduras'], DEFAULTS)).toEqual([
      'congelados',
      'frutas-verduras',
      'panaderia',
      'otros',
    ])
  })

  it('quita repetidas y desconocidas', () => {
    expect(
      completeOrder(['otros', 'otros', 'inventada' as SectionId, 'panaderia'], DEFAULTS),
    ).toEqual(['otros', 'panaderia', 'frutas-verduras', 'congelados'])
  })

  it('un orden vacío da el orden por defecto', () => {
    expect(completeOrder([], DEFAULTS)).toEqual(DEFAULTS)
  })
})

describe('groupBySection', () => {
  const at = (id: string, sectionId: SectionId, addedAt: number) => ({ id, sectionId, addedAt })

  it('agrupa en el orden del recorrido y por alta dentro de cada sección', () => {
    const groups = groupBySection(
      [at('a', 'panaderia', 3), at('b', 'frutas-verduras', 2), at('c', 'panaderia', 1)],
      DEFAULTS,
    )
    expect(groups.map((g) => [g.sectionId, g.items.map((i) => i.id)])).toEqual([
      ['frutas-verduras', ['b']],
      ['panaderia', ['c', 'a']],
    ])
  })

  it('no devuelve secciones vacías y admite lista vacía', () => {
    expect(groupBySection([], DEFAULTS)).toEqual([])
  })

  it('una sección fuera del orden va al final', () => {
    const groups = groupBySection([at('a', 'bebidas', 1), at('b', 'panaderia', 2)], DEFAULTS)
    expect(groups.map((g) => g.sectionId)).toEqual(['panaderia', 'bebidas'])
  })
})

describe('moveItem', () => {
  it('mueve hacia delante y hacia atrás sin mutar el original', () => {
    const list = ['a', 'b', 'c', 'd']
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
    expect(list).toEqual(['a', 'b', 'c', 'd'])
  })

  it('ignora movimientos nulos o fuera de rango', () => {
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], -1, 0)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })
})

describe('dragTargetIndex', () => {
  it('redondea al hueco más cercano y se queda dentro de la lista', () => {
    expect(dragTargetIndex(2, 0, 60, 12)).toBe(2)
    expect(dragTargetIndex(2, 31, 60, 12)).toBe(3)
    expect(dragTargetIndex(2, 29, 60, 12)).toBe(2)
    expect(dragTargetIndex(2, -95, 60, 12)).toBe(0)
    expect(dragTargetIndex(10, 400, 60, 12)).toBe(11)
  })

  it('con datos inválidos no se mueve', () => {
    expect(dragTargetIndex(3, 100, 0, 12)).toBe(3)
    expect(dragTargetIndex(0, 100, 60, 0)).toBe(0)
  })
})

describe('sortByRoute con posición aprendida', () => {
  const order = ['frutas-verduras', 'lacteos-huevos'] as const
  const mk = (id: string, sectionId: 'frutas-verduras' | 'lacteos-huevos', addedAt: number) => ({
    id,
    normName: id,
    sectionId,
    addedAt,
  })

  it('dentro de la sección manda lo aprendido y lo nuevo va después por orden de alta', () => {
    const items = [
      mk('nuevo', 'frutas-verduras', 1),
      mk('b', 'frutas-verduras', 2),
      mk('a', 'frutas-verduras', 3),
    ]
    const sorted = sortByRoute(items, order, { a: 0.1, b: 0.4 })
    expect(sorted.map((i) => i.id)).toEqual(['a', 'b', 'nuevo'])
  })

  it('las secciones siguen mandando aunque la posición aprendida diga otra cosa', () => {
    const items = [mk('leche', 'lacteos-huevos', 1), mk('manzana', 'frutas-verduras', 2)]
    const sorted = sortByRoute(items, order, { leche: 0.05, manzana: 0.9 })
    expect(sorted.map((i) => i.id)).toEqual(['manzana', 'leche'])
  })

  it('sin posiciones aprendidas se comporta como antes', () => {
    const items = [mk('b', 'frutas-verduras', 5), mk('a', 'frutas-verduras', 1)]
    expect(sortByRoute(items, order).map((i) => i.id)).toEqual(['a', 'b'])
  })
})
