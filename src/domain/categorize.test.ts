import { describe, expect, it } from 'vitest'
import products from '../data/products.es.json'
import { createDemoItems } from '../data/demoList'
import { SECTIONS, type SectionId } from '../data/sections'
import { buildCategoryIndex, categorize } from './categorize'

const sectionOf = (name: string) => categorize(name).sectionId

describe('product dictionary', () => {
  const sectionIds = new Set<string>(SECTIONS.map((s) => s.id))

  it('only uses sections that exist', () => {
    for (const key of Object.keys(products)) expect(sectionIds.has(key), key).toBe(true)
  })

  it('does not repeat a product in two sections', () => {
    expect(buildCategoryIndex(products).conflicts).toEqual([])
  })

  it('has at least 400 distinct entries', () => {
    expect(buildCategoryIndex(products).bySection.size).toBeGreaterThanOrEqual(400)
  })

  it('every store section has products', () => {
    for (const id of sectionIds) expect(Object.keys(products)).toContain(id)
  })
})

describe('categorize', () => {
  it.each([
    ['tomates', 'frutas-verduras'],
    ['Plátanos de Canarias', 'frutas-verduras'],
    ['pan', 'panaderia'],
    ['Pechuga de pollo', 'carne-pescado'],
    ['leche', 'lacteos-huevos'],
    ['arroz', 'despensa'],
    ['Café molido', 'desayuno-dulces'],
    ['Agua mineral', 'bebidas'],
    ['detergente', 'limpieza'],
    ['champú', 'higiene'],
    ['pañales', 'mascotas-bebe'],
    ['helado', 'congelados'],
    ['pilas', 'otros'],
    ['fabada', 'despensa'],
    ['cocacola', 'bebidas'],
    ['Coca-Cola', 'bebidas'],
    ['platos desechables', 'limpieza'],
  ])('%s → %s', (name, section) => {
    expect(sectionOf(name)).toBe(section)
  })

  it('the exact name beats the first word', () => {
    expect(sectionOf('leche de avena')).toBe('lacteos-huevos')
    expect(sectionOf('tomate frito')).toBe('despensa')
    expect(sectionOf('tomate')).toBe('frutas-verduras')
    expect(sectionOf('patatas fritas')).toBe('despensa')
    expect(sectionOf('patatas')).toBe('frutas-verduras')
    expect(sectionOf('pasta de dientes')).toBe('higiene')
    expect(sectionOf('pasta')).toBe('despensa')
    expect(sectionOf('papel higiénico')).toBe('higiene')
    expect(sectionOf('papel de cocina')).toBe('limpieza')
    expect(sectionOf('agua oxigenada')).toBe('higiene')
  })

  it('uses the first word when the full name is not there', () => {
    expect(sectionOf('Tomates pera maduros')).toBe('frutas-verduras')
    expect(sectionOf('tomate frito casero')).toBe('despensa')
    expect(sectionOf('yogur con cereales')).toBe('lacteos-huevos')
  })

  it('looks at the other words if the first one is unknown', () => {
    expect(sectionOf('botellas de agua')).toBe('bebidas')
    expect(sectionOf('bolsa de hielo')).toBe('bebidas')
  })

  it('ignores plurals, accents, capitals and quantities', () => {
    expect(sectionOf('JAMÓN Cocido')).toBe('carne-pescado')
    expect(sectionOf('Limones 1 kg')).toBe('frutas-verduras')
    expect(sectionOf('Piña')).toBe('frutas-verduras')
    expect(sectionOf('pina')).toBe('frutas-verduras')
    expect(sectionOf('café')).toBe(sectionOf('CAFE'))
  })

  it('returns "otros" when it does not know', () => {
    expect(categorize('xyzzy')).toEqual({ sectionId: 'otros', source: 'fallback' })
    expect(categorize('')).toEqual({ sectionId: 'otros', source: 'fallback' })
    expect(categorize('2 kg')).toEqual({ sectionId: 'otros', source: 'fallback' })
  })

  it('says where the section comes from', () => {
    expect(categorize('leche').source).toBe('dictionary')
  })

  describe('household memory', () => {
    const memory = new Map<string, SectionId>([
      ['leche', 'despensa'],
      ['xyzzy', 'higiene'],
    ])

    it('beats the dictionary', () => {
      expect(categorize('Leche', memory)).toEqual({ sectionId: 'despensa', source: 'memory' })
    })

    it('also remembers what the dictionary does not know', () => {
      expect(categorize('xyzzy', memory)).toEqual({ sectionId: 'higiene', source: 'memory' })
    })

    it('without a memory of that product, falls back to the dictionary', () => {
      expect(categorize('pan', memory)).toEqual({ sectionId: 'panaderia', source: 'dictionary' })
    })
  })
})

describe('consistency with the sample list', () => {
  it('categorize puts each sample product in its section', () => {
    for (const item of createDemoItems()) {
      expect(categorize(item.name).sectionId, item.name).toBe(item.sectionId)
    }
  })
})
