import { describe, expect, it } from 'vitest'
import { buildReport } from './report'
import { summarizeTrip } from './trip'
import { makeItem } from './testItems'

const T0 = 1_700_000_000_000

function summary() {
  const items = [
    makeItem({
      id: 'leche',
      name: 'Leche',
      status: 'cart',
      priceCents: 125,
      checkedAt: T0,
      checkedBy: 'ana',
    }),
    makeItem({
      id: 'pan',
      name: 'Pan',
      status: 'cart',
      priceCents: 60,
      checkedAt: T0 + 60_000,
      checkedBy: 'luis',
    }),
    makeItem({
      id: 'vino',
      name: 'Vino',
      status: 'cart',
      priceCents: 450,
      checkedAt: T0 + 120_000,
      checkedBy: 'ana',
    }),
    makeItem({
      id: 'sal',
      name: 'Sal',
      status: 'missing',
      checkedAt: T0 + 150_000,
      checkedBy: 'ana',
    }),
  ]
  return summarizeTrip(items, T0 + 600_000)
}

describe('buildReport', () => {
  const base = {
    storeName: 'Mi súper',
    lastPrices: { leche: 115, pan: 60, vino: 500 },
    budgetCents: null,
  }

  it('sums up time, products, total and what was not available', () => {
    const report = buildReport({ ...base, summary: summary(), startedAt: T0 - 60_000 })
    expect(report.durationMs).toBe(660_000)
    expect(report.purchasedCount).toBe(3)
    expect(report.totalCents).toBe(635)
    expect(report.missing).toEqual(['Sal'])
    expect(report.storeName).toBe('Mi súper')
  })

  it('without a saved start, uses the first cross-off', () => {
    const report = buildReport({ ...base, summary: summary(), startedAt: null })
    expect(report.durationMs).toBe(600_000)
  })

  it('a start after the end does not count', () => {
    const report = buildReport({ ...base, summary: summary(), startedAt: T0 + 9_000_000 })
    expect(report.durationMs).toBe(600_000)
  })

  it('lists rises and drops, the biggest first, and keeps quiet about what did not change', () => {
    const report = buildReport({ ...base, summary: summary(), startedAt: null })
    expect(report.priceChanges.map((c) => [c.name, c.diffCents])).toEqual([
      ['Vino', -50],
      ['Leche', 10],
    ])
  })

  it('says whether the budget was met', () => {
    expect(
      buildReport({ ...base, budgetCents: 600, summary: summary(), startedAt: null }).budgetMet,
    ).toBe(false)
    expect(
      buildReport({ ...base, budgetCents: 700, summary: summary(), startedAt: null }).budgetMet,
    ).toBe(true)
    expect(buildReport({ ...base, summary: summary(), startedAt: null }).budgetMet).toBeNull()
  })

  it('counts how many products each person put in', () => {
    const report = buildReport({ ...base, summary: summary(), startedAt: null })
    expect(report.byPerson).toEqual([
      { uid: 'ana', count: 2 },
      { uid: 'luis', count: 1 },
    ])
  })
})
