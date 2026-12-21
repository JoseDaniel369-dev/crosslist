import { describe, expect, it } from 'vitest'
import {
  cartTotal,
  describePriceChange,
  formatPrice,
  formatPriceDiff,
  formatPriceInput,
  lineTotal,
  parsePrice,
  priceChange,
  unitsInCart,
  unitsMissing,
} from './pricing'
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

describe('priceChange', () => {
  it('sube, baja o no cambia', () => {
    expect(priceChange(115, 125)).toEqual({ diffCents: 10, direction: 'up' })
    expect(priceChange(125, 120)).toEqual({ diffCents: -5, direction: 'down' })
    expect(priceChange(115, 115)).toBeNull()
  })

  it('sin precio previo o sin precio nuevo no hay comparación', () => {
    expect(priceChange(null, 115)).toBeNull()
    expect(priceChange(undefined, 115)).toBeNull()
    expect(priceChange(115, null)).toBeNull()
  })

  it('se escribe con signo y euros', () => {
    expect(formatPriceDiff(10)).toMatch(/^\+0,10\s€$/)
    expect(formatPriceDiff(-5)).toMatch(/^\u22120,05\s€$/)
  })

  it('se describe para leerlo en voz alta', () => {
    expect(describePriceChange({ diffCents: 10, direction: 'up' })).toMatch(
      /^Sube 0,10\s€ desde la última vez$/,
    )
    expect(describePriceChange({ diffCents: -5, direction: 'down' })).toMatch(
      /^Baja 0,05\s€ desde la última vez$/,
    )
  })
})

describe('cantidades parciales', () => {
  it('unitsInCart: todas las pedidas, o las que se metieron si son menos', () => {
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 6 }))).toBe(6)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 6, qtyInCart: 4 }))).toBe(4)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: null }))).toBe(1)
    expect(unitsInCart(makeItem({ id: 'a', status: 'pending', qty: 6, qtyInCart: 4 }))).toBe(0)
  })

  it('unitsInCart no pasa de lo pedido ni baja de cero', () => {
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 2, qtyInCart: 9 }))).toBe(2)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 2, qtyInCart: -3 }))).toBe(0)
  })

  it('unitsMissing: lo que falta de una compra parcial', () => {
    expect(unitsMissing(makeItem({ id: 'a', status: 'cart', qty: 6, qtyInCart: 4 }))).toBe(2)
    expect(unitsMissing(makeItem({ id: 'a', status: 'cart', qty: 6 }))).toBe(0)
    expect(unitsMissing(makeItem({ id: 'a', status: 'pending', qty: 6 }))).toBe(0)
  })

  it('el total del carro es proporcional a lo que entró', () => {
    const items = [
      makeItem({ id: 'yogur', status: 'cart', qty: 6, qtyInCart: 4, priceCents: 50 }),
      makeItem({ id: 'leche', status: 'cart', qty: 2, priceCents: 115 }),
    ]
    expect(cartTotal(items)).toBe(4 * 50 + 2 * 115)
  })
})
