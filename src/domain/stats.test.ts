import { describe, expect, it } from 'vitest'
import {
  averageSpend,
  monthKey,
  recentTrips,
  spendByMonth,
  spendByStore,
  topProducts,
  tripDateBlock,
  tripProducts,
} from './stats'
import type { Trip } from './types'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()

const trip = (over: Partial<Trip> & { id: string }): Trip => ({
  storeId: 'principal',
  startedAt: 0,
  endedAt: at(2026, 12, 1),
  participants: [],
  sequence: [],
  missing: [],
  totalCents: 1000,
  budgetCents: null,
  score: null,
  backtracks: null,
  forgotten: null,
  ...over,
})

const step = (normName: string) => ({ normName, at: 0, by: 'u' })

describe('spendByMonth', () => {
  it('returns the last months in order with zeros where there were no trips', () => {
    const now = at(2026, 12, 18)
    const result = spendByMonth(
      [
        trip({ id: 'a', endedAt: at(2026, 12, 2), totalCents: 3000 }),
        trip({ id: 'b', endedAt: at(2026, 12, 10), totalCents: 2000 }),
        trip({ id: 'c', endedAt: at(2026, 10, 5), totalCents: 4000 }),
        trip({ id: 'd', endedAt: at(2025, 1, 5), totalCents: 9999 }),
      ],
      now,
      3,
    )
    expect(result.map((m) => m.key)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(result.map((m) => m.totalCents)).toEqual([4000, 0, 5000])
    expect(result[2]!.trips).toBe(2)
  })

  it('handles the change of year', () => {
    const result = spendByMonth([], at(2026, 2, 10), 4)
    expect(result.map((m) => m.key)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('ignores trips that were not closed', () => {
    const result = spendByMonth([trip({ id: 'x', endedAt: null })], at(2026, 12, 18), 1)
    expect(result[0]!.totalCents).toBe(0)
  })
})

describe('spendByStore, average and recent', () => {
  const trips = [
    trip({ id: 'a', storeId: 's1', totalCents: 1000, endedAt: at(2026, 12, 1) }),
    trip({ id: 'b', storeId: 's2', totalCents: 5000, endedAt: at(2026, 12, 5) }),
    trip({ id: 'c', storeId: 's1', totalCents: 2500, endedAt: at(2026, 12, 9) }),
  ]
  it('groups by store from highest to lowest spending', () => {
    expect(spendByStore(trips)).toEqual([
      { storeId: 's2', totalCents: 5000, trips: 1 },
      { storeId: 's1', totalCents: 3500, trips: 2 },
    ])
  })
  it('rounded average and null without trips', () => {
    expect(averageSpend(trips)).toBe(2833)
    expect(averageSpend([])).toBeNull()
  })
  it('recent ones go from the last to the first', () => {
    expect(recentTrips(trips).map((t) => t.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('products', () => {
  const trips = [
    trip({ id: 'a', sequence: [step('leche'), step('pan'), step('leche')] }),
    trip({ id: 'b', sequence: [step('leche'), step('huevos')] }),
    trip({ id: 'c', sequence: [step('pan')] }),
  ]
  it('counts once per trip and sorts by frequency', () => {
    expect(topProducts(trips, 2)).toEqual([
      { normName: 'leche', count: 2 },
      { normName: 'pan', count: 2 },
    ])
  })
  it('products of a trip without repeats and in order', () => {
    expect(tripProducts(trips[0]!)).toEqual(['leche', 'pan'])
  })
  it('the month key uses local time', () => {
    expect(monthKey(at(2026, 3, 31))).toBe('2026-03')
  })
  it('the date block gives the day and a capitalized short month, in local time', () => {
    expect(tripDateBlock(at(2026, 12, 13))).toEqual({
      day: '13',
      month: 'Dic',
      weekday: 'Domingo',
    })
    expect(tripDateBlock(at(2026, 3, 1))).toEqual({ day: '1', month: 'Mar', weekday: 'Domingo' })
  })
})
