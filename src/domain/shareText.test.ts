import { describe, expect, it } from 'vitest'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { parseList } from './parseList'
import { formatListText } from './shareText'
import { makeItem } from './testItems'

const items = [
  makeItem({ id: 'a', name: 'Leche entera', qty: 2, sectionId: 'lacteos-huevos', addedAt: 3 }),
  makeItem({ id: 'b', name: 'Tomates', unit: '1 kg', sectionId: 'frutas-verduras', addedAt: 1 }),
  makeItem({ id: 'c', name: 'Pan', sectionId: 'panaderia', note: 'integral', addedAt: 2 }),
  makeItem({ id: 'd', name: 'Aceite', sectionId: 'despensa', unit: 'botella', addedAt: 4 }),
  makeItem({ id: 'e', name: 'Hecho', status: 'cart', sectionId: 'despensa' }),
]

describe('formatListText', () => {
  const text = formatListText(items, DEFAULT_SECTION_ORDER, 'Lista de la compra · Casa')

  it('agrupa por sección en el orden del recorrido', () => {
    expect(text).toBe(
      [
        'Lista de la compra · Casa',
        '',
        'Frutas y verduras:',
        '- Tomates 1 kg',
        '',
        'Panadería:',
        '- Pan · integral',
        '',
        'Lácteos y huevos:',
        '- Leche entera x2',
        '',
        'Despensa:',
        '- Aceite (botella)',
      ].join('\n'),
    )
  })

  it('no incluye lo que ya está en el carro', () => {
    expect(text).not.toContain('Hecho')
  })

  it('una lista vacía solo lleva el título', () => {
    expect(formatListText([], DEFAULT_SECTION_ORDER, 'Lista')).toBe('Lista')
  })

  it('si se pega de vuelta, recupera los productos (sin cabeceras ni título)', () => {
    const parsed = parseList(text.split('\n').slice(1).join('\n'))
    expect(parsed.map((p) => [p.name, p.qty, p.unit])).toEqual(
      expect.arrayContaining([
        ['Tomates', null, '1 kg'],
        ['Leche entera', 2, null],
      ]),
    )
    expect(parsed.some((p) => p.name.endsWith(':'))).toBe(false)
  })
})
