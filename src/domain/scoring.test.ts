import { describe, expect, it } from 'vitest'
import {
  countBacktracks,
  isPerfect,
  scoreSegments,
  scoreTrip,
  usualPace,
  WEIGHTS,
  type PastTrip,
  type ScoreInput,
} from './scoring'

describe('countBacktracks', () => {
  it('a clean route has no returns', () => {
    expect(countBacktracks(['frutas-verduras', 'frutas-verduras', 'lacteos-huevos'])).toBe(0)
    expect(countBacktracks([])).toBe(0)
  })

  it('going back to a section already left counts as a return', () => {
    expect(countBacktracks(['frutas-verduras', 'lacteos-huevos', 'frutas-verduras'])).toBe(1)
  })

  it('each return counts, but staying in the section does not', () => {
    const seq = ['panaderia', 'bebidas', 'panaderia', 'panaderia', 'bebidas', 'congelados'] as const
    expect(countBacktracks(seq)).toBe(2)
  })
})

const perfect: ScoreInput = {
  total: 10,
  forgotten: 0,
  backtracks: 0,
  durationMs: 600_000,
  resolved: 10,
  usualMsPerItem: 60_000,
  burst: false,
  totalCents: 4000,
  budgetCents: 5000,
}

describe('scoreTrip', () => {
  it('a perfect trip scores 100', () => {
    const r = scoreTrip(perfect)
    expect(r.score).toBe(100)
    expect(r.forgetting).toBe(40)
    expect(r.route).toBe(25)
    expect(r.time).toBe(20)
    expect(r.budget).toBe(15)
  })

  it('the weights add up to 100', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('each forgotten product takes off from the forgotten part', () => {
    // 2 of 10 forgotten: 0.8 × 40 = 32 instead of 40.
    expect(scoreTrip({ ...perfect, forgotten: 2 }).score).toBe(92)
  })

  it('each return takes off a quarter of the route part', () => {
    expect(scoreTrip({ ...perfect, backtracks: 1 }).score).toBe(94) // 25 · 0,75 = 18,75
    expect(scoreTrip({ ...perfect, backtracks: 4 }).score).toBe(75)
    expect(scoreTrip({ ...perfect, backtracks: 9 }).score).toBe(75)
  })

  it('being slower than your average takes off in proportion; being faster gives no extra', () => {
    // Twice as slow: 0.5 × 20 = 10.
    expect(scoreTrip({ ...perfect, durationMs: 1_200_000 }).score).toBe(90)
    expect(scoreTrip({ ...perfect, durationMs: 300_000 }).score).toBe(100)
  })

  it('going over budget takes off: twice as fast as you go over, down to nothing', () => {
    // 10 % over: 1 − 0.2 = 0.8 → 12 of 15.
    expect(scoreTrip({ ...perfect, totalCents: 5500 }).score).toBe(97)
    expect(scoreTrip({ ...perfect, totalCents: 7500 }).score).toBe(85)
  })

  it('without a budget its weight is spread and 100 can be reached', () => {
    const r = scoreTrip({ ...perfect, budgetCents: null })
    expect(r.score).toBe(100)
    expect(r.budget).toBeNull()
    // The remaining 85 points are spread: 40 → 47, 25 → 29, 20 → 24.
    expect(r.forgetting + r.route + (r.time ?? 0)).toBeGreaterThanOrEqual(99)
  })

  it('without previous trips or with a burst of cross-offs, time does not count', () => {
    expect(scoreTrip({ ...perfect, usualMsPerItem: null, durationMs: 9_999_999 }).time).toBeNull()
    expect(scoreTrip({ ...perfect, burst: true }).time).toBeNull()
    expect(scoreTrip({ ...perfect, resolved: 2 }).time).toBeNull()
  })

  it('with everything wrong it does not go below 0 or above 100', () => {
    const worst = scoreTrip({
      ...perfect,
      forgotten: 10,
      backtracks: 8,
      durationMs: 99_999_999,
      totalCents: 99_999,
    })
    expect(worst.score).toBe(0)
    expect(scoreTrip(perfect).score).toBeLessThanOrEqual(100)
  })

  it('a trip without products does not divide by zero', () => {
    expect(scoreTrip({ ...perfect, total: 0, resolved: 0 }).score).toBeGreaterThan(0)
  })
})

describe('usualPace', () => {
  const trip = (durationMin: number, items: number, gapSec = 30): PastTrip => ({
    startedAt: 0,
    endedAt: durationMin * 60_000,
    steps: Array.from({ length: items }, (_, i) => ({ at: i * gapSec * 1000 })),
    missing: 0,
  })

  it('at least two previous trips are needed', () => {
    expect(usualPace([])).toBeNull()
    expect(usualPace([trip(20, 10)])).toBeNull()
  })

  it('average ms per product', () => {
    // 10 min / 10 = 60 s; 30 min / 10 = 180 s → 120 s on average.
    expect(usualPace([trip(10, 10), trip(30, 10)])).toBe(120_000)
  })

  it('ignores trips without a duration, very small or in a burst', () => {
    const burst = trip(10, 10, 1)
    const tiny = trip(10, 2)
    const instant: PastTrip = {
      startedAt: 5,
      endedAt: 5,
      steps: [{ at: 1 }, { at: 40_000 }, { at: 80_000 }],
      missing: 0,
    }
    expect(usualPace([burst, tiny, instant, trip(10, 10), trip(20, 10)])).toBe(90_000)
  })
})

describe('isPerfect', () => {
  it('nothing forgotten, no returns and a high score', () => {
    expect(isPerfect(95, 0, 0)).toBe(true)
    expect(isPerfect(95, 1, 0)).toBe(false)
    expect(isPerfect(95, 0, 1)).toBe(false)
    expect(isPerfect(79, 0, 0)).toBe(false)
  })
})

describe('scoreSegments', () => {
  it('spreads the maximums over the measured parts and they add up to 100', () => {
    const segs = scoreSegments({ score: 90, forgetting: 40, route: 25, time: 20, budget: 5 })
    expect(segs.map((x) => [x.key, x.max])).toEqual([
      ['forgetting', 40],
      ['route', 25],
      ['time', 20],
      ['budget', 15],
    ])
  })
  it('without time or budget, the weight goes to the other two', () => {
    const segs = scoreSegments({ score: 100, forgetting: 62, route: 38, time: null, budget: null })
    expect(segs.map((x) => [x.key, x.points, x.max])).toEqual([
      ['forgetting', 62, 62],
      ['route', 38, 38],
    ])
  })
})
