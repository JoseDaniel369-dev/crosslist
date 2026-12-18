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
