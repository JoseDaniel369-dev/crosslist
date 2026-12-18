import { describe, expect, it } from 'vitest'
import products from '../data/products.es.json'
import { createDemoItems } from '../data/demoList'
import { SECTIONS, type SectionId } from '../data/sections'
import { buildCategoryIndex, categorize } from './categorize'

const sectionOf = (name: string) => categorize(name).sectionId

describe('diccionario de productos', () => {
  const sectionIds = new Set<string>(SECTIONS.map((s) => s.id))

  it('solo usa secciones que existen', () => {
    for (const key of Object.keys(products)) expect(sectionIds.has(key), key).toBe(true)
  })

  it('no repite un producto en dos secciones', () => {
    expect(buildCategoryIndex(products).conflicts).toEqual([])
  })

  it('tiene al menos 400 entradas distintas', () => {
    expect(buildCategoryIndex(products).bySection.size).toBeGreaterThanOrEqual(400)
  })

  it('cada sección de la tienda tiene productos', () => {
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

  it('el nombre exacto gana a la primera palabra', () => {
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

  it('usa la primera palabra cuando el nombre completo no está', () => {
    expect(sectionOf('Tomates pera maduros')).toBe('frutas-verduras')
    expect(sectionOf('tomate frito casero')).toBe('despensa')
    expect(sectionOf('yogur con cereales')).toBe('lacteos-huevos')
  })

  it('busca en el resto de palabras si la primera no es conocida', () => {
    expect(sectionOf('botellas de agua')).toBe('bebidas')
    expect(sectionOf('bolsa de hielo')).toBe('bebidas')
  })

  it('ignora plurales, tildes, mayúsculas y cantidades', () => {
    expect(sectionOf('JAMÓN Cocido')).toBe('carne-pescado')
    expect(sectionOf('Limones 1 kg')).toBe('frutas-verduras')
    expect(sectionOf('Piña')).toBe('frutas-verduras')
    expect(sectionOf('pina')).toBe('frutas-verduras')
    expect(sectionOf('café')).toBe(sectionOf('CAFE'))
  })

  it('devuelve "otros" si no sabe', () => {
    expect(categorize('xyzzy')).toEqual({ sectionId: 'otros', source: 'fallback' })
    expect(categorize('')).toEqual({ sectionId: 'otros', source: 'fallback' })
    expect(categorize('2 kg')).toEqual({ sectionId: 'otros', source: 'fallback' })
  })

  it('indica de dónde sale la sección', () => {
    expect(categorize('leche').source).toBe('dictionary')
  })

  describe('memoria del hogar', () => {
    const memory = new Map<string, SectionId>([
      ['leche', 'despensa'],
      ['xyzzy', 'higiene'],
    ])

    it('manda sobre el diccionario', () => {
      expect(categorize('Leche', memory)).toEqual({ sectionId: 'despensa', source: 'memory' })
    })

    it('recuerda también lo que el diccionario no conoce', () => {
      expect(categorize('xyzzy', memory)).toEqual({ sectionId: 'higiene', source: 'memory' })
    })

    it('si no hay recuerdo de ese producto, cae al diccionario', () => {
      expect(categorize('pan', memory)).toEqual({ sectionId: 'panaderia', source: 'dictionary' })
    })
  })
})

describe('coherencia con la lista de ejemplo', () => {
  it('categorize coloca cada producto de ejemplo en su sección', () => {
    for (const item of createDemoItems()) {
      expect(categorize(item.name).sectionId, item.name).toBe(item.sectionId)
    }
  })
})
