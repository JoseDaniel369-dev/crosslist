import { describe, expect, it } from 'vitest'
import {
  cleanTemplateName,
  itemsToTemplate,
  MAX_TEMPLATE_ITEMS,
  sanitizeTemplateItems,
  templateToParsed,
} from './templates'
import { makeItem } from './testItems'

describe('itemsToTemplate', () => {
  it('guarda lo pendiente y suma cantidades de lo repetido', () => {
    const items = [
      makeItem({ id: 'a', name: 'Leche', normName: 'leche', qty: 2 }),
      makeItem({ id: 'b', name: 'Leche', normName: 'leche', qty: 3 }),
      makeItem({ id: 'c', name: 'Pan', normName: 'pan', unit: 'barra' }),
      makeItem({ id: 'd', name: 'Sal', normName: 'sal', status: 'cart' }),
    ]
    expect(itemsToTemplate(items)).toEqual([
      { name: 'Leche', qty: 5, unit: null },
      { name: 'Pan', qty: null, unit: 'barra' },
    ])
  })

  it('no pasa del límite de productos', () => {
    const many = Array.from({ length: MAX_TEMPLATE_ITEMS + 20 }, (_, i) =>
      makeItem({ id: `i${i}`, name: `P${i}`, normName: `p${i}` }),
    )
    expect(itemsToTemplate(many)).toHaveLength(MAX_TEMPLATE_ITEMS)
  })
})

describe('sanitizeTemplateItems', () => {
  it('descarta lo que no es un producto y recorta a los límites de las reglas', () => {
    const items = sanitizeTemplateItems([
      { name: '  Carbón ', qty: 2.9, unit: '  saco ' },
      { name: '', qty: 1 },
      { qty: 1 },
      'basura',
      null,
      { name: 'x'.repeat(300), qty: 500, unit: 'u'.repeat(80) },
      { name: 'Hielo', qty: 'muchos', unit: 4 },
    ])
    expect(items[0]).toEqual({ name: 'Carbón', qty: 2, unit: 'saco' })
    expect(items).toHaveLength(3)
    expect(items[1]!.name).toHaveLength(120)
    expect(items[1]!.qty).toBe(99)
    expect(items[1]!.unit).toHaveLength(40)
    expect(items[2]).toEqual({ name: 'Hielo', qty: null, unit: null })
  })

  it('algo que no es una lista queda vacío', () => {
    expect(sanitizeTemplateItems('carbón')).toEqual([])
    expect(sanitizeTemplateItems(undefined)).toEqual([])
  })
})

describe('templateToParsed y nombre', () => {
  it('la plantilla se convierte en productos para añadir', () => {
    expect(templateToParsed({ items: [{ name: 'Carbón', qty: 2, unit: null }] })).toEqual([
      { name: 'Carbón', qty: 2, unit: null },
    ])
  })

  it('limpia el nombre', () => {
    expect(cleanTemplateName('  Barbacoa   de  verano ')).toBe('Barbacoa de verano')
    expect(cleanTemplateName('   ')).toBeNull()
    expect(cleanTemplateName('x'.repeat(60))).toHaveLength(40)
  })
})
