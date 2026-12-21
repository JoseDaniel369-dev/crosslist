import { describe, expect, it } from 'vitest'
import { estimatePending, formatEstimate } from './estimate'
import { makeItem } from './testItems'

const prices = { leche: 115, pan: 60, vino: 450 }

describe('estimatePending', () => {
  it('suma precio × cantidad de lo pendiente con precio conocido', () => {
    const items = [
      makeItem({ id: 'leche', qty: 2 }),
      makeItem({ id: 'pan' }),
      makeItem({ id: 'sal' }),
    ]
    expect(estimatePending(items, prices)).toEqual({ cents: 290, priced: 2, unpriced: 1 })
  })

  it('ignora lo que ya está en el carro o no había', () => {
    const items = [
      makeItem({ id: 'leche', status: 'cart', priceCents: 115 }),
      makeItem({ id: 'vino', status: 'missing' }),
      makeItem({ id: 'pan' }),
    ]
    expect(estimatePending(items, prices)).toEqual({ cents: 60, priced: 1, unpriced: 0 })
  })

  it('una lista vacía cuesta cero', () => {
    expect(estimatePending([], prices)).toEqual({ cents: 0, priced: 0, unpriced: 0 })
  })
})

describe('formatEstimate', () => {
  it('redondea a euros y lleva el «~»', () => {
    expect(formatEstimate(4730)).toMatch(/^~47\s€$/)
    expect(formatEstimate(1249)).toMatch(/^~12\s€$/)
    expect(formatEstimate(1250)).toMatch(/^~13\s€$/)
  })
})
