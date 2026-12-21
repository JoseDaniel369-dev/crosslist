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

  it.each(['', 'abc', '1,234', '-1', '1,1,1', '10000000'])('rejects "%s"', (input) => {
    expect(parsePrice(input)).toBeNull()
  })
})

describe('format', () => {
  it('formats in euros, Spanish style', () => {
    expect(formatPrice(115).replace(/\s/g, ' ')).toBe('1,15 €')
    expect(formatPriceInput(230)).toBe('2,30')
  })
})

describe('totals', () => {
  it('multiplies the price by the quantity', () => {
    expect(lineTotal(115, 2)).toBe(230)
    expect(lineTotal(115, null)).toBe(115)
  })

  it('adds up only what is in the cart and has a price', () => {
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
  it('goes up, down or stays the same', () => {
    expect(priceChange(115, 125)).toEqual({ diffCents: 10, direction: 'up' })
    expect(priceChange(125, 120)).toEqual({ diffCents: -5, direction: 'down' })
    expect(priceChange(115, 115)).toBeNull()
  })

  it('without a previous or a new price there is no comparison', () => {
    expect(priceChange(null, 115)).toBeNull()
    expect(priceChange(undefined, 115)).toBeNull()
    expect(priceChange(115, null)).toBeNull()
  })

  it('is written with a sign and euros', () => {
    expect(formatPriceDiff(10)).toMatch(/^\+0,10\s€$/)
    expect(formatPriceDiff(-5)).toMatch(/^\u22120,05\s€$/)
  })

  it('is described to be read aloud', () => {
    expect(describePriceChange({ diffCents: 10, direction: 'up' })).toMatch(
      /^Sube 0,10\s€ desde la última vez$/,
    )
    expect(describePriceChange({ diffCents: -5, direction: 'down' })).toMatch(
      /^Baja 0,05\s€ desde la última vez$/,
    )
  })
})

describe('partial quantities', () => {
  it('unitsInCart: all the requested ones, or the ones put in if fewer', () => {
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 6 }))).toBe(6)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 6, qtyInCart: 4 }))).toBe(4)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: null }))).toBe(1)
    expect(unitsInCart(makeItem({ id: 'a', status: 'pending', qty: 6, qtyInCart: 4 }))).toBe(0)
  })

  it('unitsInCart does not go above what was requested or below zero', () => {
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 2, qtyInCart: 9 }))).toBe(2)
    expect(unitsInCart(makeItem({ id: 'a', status: 'cart', qty: 2, qtyInCart: -3 }))).toBe(0)
  })

  it('unitsMissing: what is missing from a partial purchase', () => {
    expect(unitsMissing(makeItem({ id: 'a', status: 'cart', qty: 6, qtyInCart: 4 }))).toBe(2)
    expect(unitsMissing(makeItem({ id: 'a', status: 'cart', qty: 6 }))).toBe(0)
    expect(unitsMissing(makeItem({ id: 'a', status: 'pending', qty: 6 }))).toBe(0)
  })

  it('the cart total is proportional to what went in', () => {
    const items = [
      makeItem({ id: 'yogur', status: 'cart', qty: 6, qtyInCart: 4, priceCents: 50 }),
      makeItem({ id: 'leche', status: 'cart', qty: 2, priceCents: 115 }),
    ]
    expect(cartTotal(items)).toBe(4 * 50 + 2 * 115)
  })
})
