import { describe, expect, it } from 'vitest'
import { estimatePending, formatEstimate } from './estimate'
import { makeItem } from './testItems'

const prices = { leche: 115, pan: 60, vino: 450 }

describe('estimatePending', () => {
  it('adds up price × quantity of what is pending with a known price', () => {
    const items = [
      makeItem({ id: 'leche', qty: 2 }),
      makeItem({ id: 'pan' }),
      makeItem({ id: 'sal' }),
    ]
    expect(estimatePending(items, prices)).toEqual({ cents: 290, priced: 2, unpriced: 1 })
  })

  it('ignores what is already in the cart or was not available', () => {
    const items = [
      makeItem({ id: 'leche', status: 'cart', priceCents: 115 }),
      makeItem({ id: 'vino', status: 'missing' }),
      makeItem({ id: 'pan' }),
    ]
    expect(estimatePending(items, prices)).toEqual({ cents: 60, priced: 1, unpriced: 0 })
  })

  it('an empty list costs zero', () => {
    expect(estimatePending([], prices)).toEqual({ cents: 0, priced: 0, unpriced: 0 })
  })
})

describe('formatEstimate', () => {
  it('rounds to euros and carries the «~»', () => {
    expect(formatEstimate(4730)).toMatch(/^~47\s€$/)
    expect(formatEstimate(1249)).toMatch(/^~12\s€$/)
    expect(formatEstimate(1250)).toMatch(/^~13\s€$/)
  })
})
