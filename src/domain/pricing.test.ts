import { describe, expect, it } from 'vitest'
import { cartTotal, formatPrice, formatPriceInput, lineTotal, parsePrice } from './pricing'
import { makeItem } from './testItems'

describe('parsePrice', () => {
  it.each([
    ['1,15', 115],
    ['1.15', 115],
    ['1', 100],
    ['2,3', 230],
    [' 2,30 € ', 230],
    ['0,99', 99],
    ['12,', 1200],
  ])('"%s" → %i céntimos', (input, cents) => {
    expect(parsePrice(input)).toBe(cents)
  })

  it.each(['', 'abc', '1,234', '-1', '1,1,1', '10000000'])('rechaza "%s"', (input) => {
    expect(parsePrice(input)).toBeNull()
  })
})

describe('formato', () => {
  it('formatea en euros al estilo español', () => {
    expect(formatPrice(115).replace(/\s/g, ' ')).toBe('1,15 €')
    expect(formatPriceInput(230)).toBe('2,30')
  })
})

describe('totales', () => {
  it('multiplica el precio por la cantidad', () => {
    expect(lineTotal(115, 2)).toBe(230)
    expect(lineTotal(115, null)).toBe(115)
  })

  it('suma solo lo que está en el carro y tiene precio', () => {
    const items = [
      makeItem({ id: 'leche', status: 'cart', priceCents: 115, qty: 2 }),
      makeItem({ id: 'pan', status: 'cart', priceCents: 60 }),
      makeItem({ id: 'huevos', status: 'pending', priceCents: 235 }),
      makeItem({ id: 'sal', status: 'cart', priceCents: null }),
      makeItem({ id: 'atún', status: 'missing', priceCents: 300 }),
    ]
    expect(cartTotal(items)).toBe(290)
  })
})
