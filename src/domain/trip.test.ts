import { describe, expect, it } from 'vitest'
import { makeItem } from './testItems'
import { summarizeTrip, tripIdFor } from './trip'

const NOW = 10_000

describe('summarizeTrip', () => {
  const items = [
    makeItem({
      id: 'b',
      normName: 'pan',
      status: 'cart',
      checkedAt: 300,
      checkedBy: 'bob',
      priceCents: 100,
      qty: 2,
    }),
    makeItem({
      id: 'a',
      normName: 'leche',
      status: 'cart',
      checkedAt: 200,
      checkedBy: 'ana',
      priceCents: 115,
    }),
    makeItem({ id: 'c', normName: 'queso', status: 'missing', checkedAt: 250, checkedBy: 'ana' }),
    makeItem({ id: 'd', normName: 'huevo' }),
  ]

  it('sorts the sequence by cross-off time', () => {
    expect(summarizeTrip(items, NOW).sequence).toEqual([
      { normName: 'leche', at: 200, by: 'ana' },
      { normName: 'pan', at: 300, by: 'bob' },
    ])
  })

  it('separates what was bought, what was not available and what is pending', () => {
    const s = summarizeTrip(items, NOW)
    expect(s.purchased.map((i) => i.id)).toEqual(['a', 'b'])
    expect(s.notFound.map((i) => i.id)).toEqual(['c'])
    expect(s.missing).toEqual(['queso'])
  })

  it('adds up the total with price × quantity', () => {
    expect(summarizeTrip(items, NOW).totalCents).toBe(115 + 200)
  })

  it('starts at the first cross-off and ends now', () => {
    const s = summarizeTrip(items, NOW)
    expect(s.startedAt).toBe(200)
    expect(s.endedAt).toBe(NOW)
  })

  it('lists the participants without repeats', () => {
    expect(summarizeTrip(items, NOW).participants.sort()).toEqual(['ana', 'bob'])
  })

  it('with nothing resolved, starts now and has no participants', () => {
    const s = summarizeTrip([makeItem({ id: 'x' })], NOW)
    expect(s).toMatchObject({ startedAt: NOW, participants: [], sequence: [], totalCents: 0 })
  })
})

describe('tripIdFor', () => {
  it('is the same for the same products, in any order', () => {
    const a = tripIdFor([{ id: 'x1' }, { id: 'y2' }, { id: 'z3' }])
    const b = tripIdFor([{ id: 'z3' }, { id: 'x1' }, { id: 'y2' }])
    expect(a).toBe(b)
  })

  it('changes if a single product changes', () => {
    expect(tripIdFor([{ id: 'x1' }, { id: 'y2' }])).not.toBe(
      tripIdFor([{ id: 'x1' }, { id: 'y3' }]),
    )
    expect(tripIdFor([{ id: 'x1' }])).not.toBe(tripIdFor([{ id: 'x1' }, { id: 'y2' }]))
  })

  it('is a valid Firestore id (no slashes, short and stable)', () => {
    const id = tripIdFor(Array.from({ length: 300 }, (_, i) => ({ id: 'producto-' + i })))
    expect(id).toMatch(/^c[0-9a-z]+$/)
    expect(id.length).toBeLessThan(20)
  })
})

describe('partial purchases', () => {
  const items = [
    makeItem({
      id: 'yogur',
      normName: 'yogur',
      status: 'cart',
      qty: 6,
      qtyInCart: 4,
      priceCents: 50,
      checkedAt: 100,
      checkedBy: 'ana',
    }),
    makeItem({
      id: 'leche',
      normName: 'leche',
      status: 'cart',
      qty: 2,
      priceCents: 115,
      checkedAt: 200,
      checkedBy: 'ana',
    }),
  ]

  it('the total is proportional and what is missing is noted', () => {
    const summary = summarizeTrip(items, NOW)
    expect(summary.totalCents).toBe(4 * 50 + 2 * 115)
    expect(summary.partial).toHaveLength(1)
    expect(summary.partial[0]).toMatchObject({ bought: 4, remaining: 2 })
    expect(summary.partial[0]!.item.id).toBe('yogur')
  })

  it('the partial product also counts as bought', () => {
    const summary = summarizeTrip(items, NOW)
    expect(summary.purchased.map((i) => i.id)).toEqual(['yogur', 'leche'])
  })

  it('without partial purchases nothing is pending', () => {
    expect(summarizeTrip([items[1]!], NOW).partial).toEqual([])
  })
})
