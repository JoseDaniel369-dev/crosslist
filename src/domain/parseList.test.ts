import { describe, expect, it } from 'vitest'
import { parseList } from './parseList'

const item = (name: string, qty: number | null = null, unit: string | null = null) => ({
  name,
  qty,
  unit,
})

describe('parseList: list format', () => {
  it('one line per product', () => {
    expect(parseList('leche\npan\nhuevos')).toEqual([item('Leche'), item('Pan'), item('Huevos')])
  })

  it('accepts Windows line breaks and blank lines', () => {
    expect(parseList('leche\r\n\r\npan\r\n')).toEqual([item('Leche'), item('Pan')])
  })

  it('removes bullets and checkboxes', () => {
    expect(parseList('- leche\n* pan\n• huevos\n[ ] arroz\n[x] sal\n☐ aceite\n✅ café')).toEqual([
      item('Leche'),
      item('Pan'),
      item('Huevos'),
      item('Arroz'),
      item('Sal'),
      item('Aceite'),
      item('Café'),
    ])
  })

  it('removes numbering without mistaking it for quantities', () => {
    expect(parseList('1. leche\n2) pan\n3 - huevos')).toEqual([
      item('Leche'),
      item('Pan'),
      item('Huevos'),
    ])
  })

  it('removes emoji, number ones too', () => {
    expect(parseList('🥛 Leche\nPan 🍞\n1️⃣ Huevos\n👩🏽‍🌾 Fruta')).toEqual([
      item('Leche'),
      item('Pan'),
      item('Huevos'),
      item('Fruta'),
    ])
  })

  it('splits several products on the same line', () => {
    expect(parseList('leche, pan; huevos')).toEqual([item('Leche'), item('Pan'), item('Huevos')])
  })

  it('does not split on the decimal comma', () => {
    expect(parseList('leche 1,5 L, pan')).toEqual([item('Leche', null, '1,5 L'), item('Pan')])
  })

  it('ignores chat titles and notices', () => {
    expect(
      parseList(
        'Lista de la compra:\nLa compra\n<Multimedia omitido>\nleche\nSe eliminó este mensaje',
      ),
    ).toEqual([item('Leche')])
  })

  it('removes the header of WhatsApp messages', () => {
    expect(
      parseList(
        '[17/12/26, 12:30:45] Ana: leche\n17/12/2026, 12:31 - Luis: 2 yogures\n[17/12/26, 9:05 p. m.] Ana: pan',
      ),
    ).toEqual([item('Leche'), item('Yogures', 2), item('Pan')])
  })

  it('an empty text or one without products gives an empty list', () => {
    expect(parseList('')).toEqual([])
    expect(parseList('  \n 🙂 \n- \n12')).toEqual([])
  })
})

describe('parseList: quantities', () => {
  it.each([
    ['2 leches', item('Leches', 2)],
    ['6 huevos', item('Huevos', 6)],
    ['dos leches', item('Leches', 2)],
    ['2x yogures', item('Yogures', 2)],
    ['2 x yogures', item('Yogures', 2)],
    ['x3 yogures', item('Yogures', 3)],
    ['yogures x2', item('Yogures', 2)],
    ['yogures 2x', item('Yogures', 2)],
    ['yogures (x4)', item('Yogures', 4)],
    ['yogures 4 uds', item('Yogures', 4)],
    ['una lechuga', item('Lechuga')],
    ['un melón', item('Melón')],
  ])('%s', (texto, esperado) => {
    expect(parseList(texto)).toEqual([esperado])
  })

  it('does not take part of the name as a quantity', () => {
    expect(parseList('7up')).toEqual([item('7up')])
    expect(parseList('Leche 0%')).toEqual([item('Leche 0%')])
  })

  it('ignores absurd quantities', () => {
    expect(parseList('150 leches')).toEqual([item('150 leches')])
  })
})

describe('parseList: units', () => {
  it.each([
    ['1kg tomates', item('Tomates', null, '1 kg')],
    ['1 kg de tomates', item('Tomates', null, '1 kg')],
    ['tomates 1kg', item('Tomates', null, '1 kg')],
    ['tomates - 1 kg', item('Tomates', null, '1 kg')],
    ['2 kilos de patatas', item('Patatas', null, '2 kg')],
    ['un kilo de naranjas', item('Naranjas', null, '1 kg')],
    ['500 gr de jamón', item('Jamón', null, '500 g')],
    ['250g queso', item('Queso', null, '250 g')],
    ['1,5L agua', item('Agua', null, '1,5 L')],
    ['dos litros de leche', item('Leche', null, '2 L')],
    ['leche 1 litro', item('Leche', null, '1 L')],
    ['medio kilo de cebollas', item('Cebollas', null, 'medio kilo')],
    ['media docena de huevos', item('Huevos', null, 'media docena')],
    ['una docena de huevos', item('Huevos', null, 'docena')],
    ['docena de huevos', item('Huevos', null, 'docena')],
    ['2 docenas de huevos', item('Huevos', 2, 'docena')],
  ])('%s', (texto, esperado) => {
    expect(parseList(texto)).toEqual([esperado])
  })

  it('does not mix up words that start like a unit', () => {
    expect(parseList('2 gambas')).toEqual([item('Gambas', 2)])
    expect(parseList('3 limones')).toEqual([item('Limones', 3)])
    expect(parseList('un lunes')).toEqual([item('Lunes')])
  })

  it('combines quantity and unit', () => {
    expect(parseList('2 bolsas de patatas 1kg')).toEqual([item('Bolsas de patatas', 2, '1 kg')])
  })
})

describe('parseList: repeated items', () => {
  it('merges repeated items and adds up the quantities', () => {
    expect(parseList('leche\n2 leches\nLeche')).toEqual([item('Leche', 4)])
  })

  it('merges even if the plural or the accents change', () => {
    expect(parseList('Tomates\ntomate\nTOMATES')).toEqual([item('Tomates', 3)])
  })

  it('with the same unit it adds up; with a different unit it keeps them apart', () => {
    expect(parseList('tomates 1kg\ntomates 1kg\ntomates 2kg')).toEqual([
      item('Tomates', 2, '1 kg'),
      item('Tomates', null, '2 kg'),
    ])
  })

  it('keeps the order of first appearance', () => {
    expect(parseList('pan\nleche\npan')).toEqual([item('Pan', 2), item('Leche')])
  })
})
