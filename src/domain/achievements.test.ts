import { describe, expect, it } from 'vitest'
import {
  activeStreak,
  EMPTY_GAMIFICATION,
  evaluateTrip,
  previousWeek,
  weekKey,
  type Gamification,
  type TripFacts,
} from './achievements'

// Monday 7 December 2026 at noon (local time).
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()

const facts = (over: Partial<TripFacts> = {}): TripFacts => ({
  endedAt: at(2026, 12, 9),
  score: 95,
  forgotten: 0,
  backtracks: 0,
  purchased: 10,
  durationMs: 1_200_000,
  budgetMet: null,
  frozenLast: false,
  distinctSections: 5,
  participants: 1,
  ...over,
})

describe('weekKey', () => {
  it('ISO week in local time, with weeks starting on Monday', () => {
    expect(weekKey(at(2026, 12, 7))).toBe('2026-W50') // lunes
    expect(weekKey(at(2026, 12, 13))).toBe('2026-W50') // domingo
    expect(weekKey(at(2026, 12, 14))).toBe('2026-W51')
  })

  it('Thursday decides the year: late December and early January', () => {
    expect(weekKey(at(2026, 12, 31))).toBe('2026-W53')
    expect(weekKey(at(2027, 1, 1))).toBe('2026-W53')
    expect(weekKey(at(2027, 1, 4))).toBe('2027-W01')
  })
})

describe('previousWeek', () => {
  it('subtracts a week, also across a year change', () => {
    expect(previousWeek('2026-W50')).toBe('2026-W49')
    expect(previousWeek('2027-W01')).toBe('2026-W53')
    expect(previousWeek('2026-W01')).toBe('2025-W52')
  })
})

describe('evaluateTrip', () => {
  it('the first trip adds to the counters and unlocks «Primera compra»', () => {
    const r = evaluateTrip(EMPTY_GAMIFICATION, facts())
    expect(r.next.counters).toEqual({ trips: 1, purchased: 10, noForgetting: 1 })
    expect(r.newlyUnlocked).toContain('primera-compra')
    expect(r.next.unlocked['primera-compra']).toBe(facts().endedAt)
  })

  it('an already unlocked achievement does not show up again', () => {
    const first = evaluateTrip(EMPTY_GAMIFICATION, facts())
    const second = evaluateTrip(first.next, facts({ endedAt: at(2026, 12, 10) }))
    expect(second.newlyUnlocked).not.toContain('primera-compra')
    expect(second.next.unlocked['primera-compra']).toBe(facts().endedAt)
  })

  it('«Sin olvidos ×5» on the fifth trip with nothing pending', () => {
    let meta: Gamification = EMPTY_GAMIFICATION
    for (let i = 0; i < 4; i++) meta = evaluateTrip(meta, facts()).next
    expect(meta.unlocked['sin-olvidos-5']).toBeUndefined()
    // A trip with forgotten products does not count.
    meta = evaluateTrip(meta, facts({ forgotten: 1, score: 70 })).next
    expect(meta.counters.noForgetting).toBe(4)
    const fifth = evaluateTrip(meta, facts())
    expect(fifth.newlyUnlocked).toContain('sin-olvidos-5')
  })

  it('«Ruta perfecta» needs 5 products, 3 sections and no going back', () => {
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts()).newlyUnlocked).toContain('ruta-perfecta')
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts({ purchased: 4 })).newlyUnlocked).not.toContain(
      'ruta-perfecta',
    )
    expect(
      evaluateTrip(EMPTY_GAMIFICATION, facts({ distinctSections: 2 })).newlyUnlocked,
    ).not.toContain('ruta-perfecta')
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts({ backtracks: 1 })).newlyUnlocked).not.toContain(
      'ruta-perfecta',
    )
  })

  it('budget met, frozen food last and team shopping', () => {
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts({ budgetMet: true })).newlyUnlocked).toContain(
      'presupuesto',
    )
    expect(
      evaluateTrip(EMPTY_GAMIFICATION, facts({ budgetMet: false })).newlyUnlocked,
    ).not.toContain('presupuesto')
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts({ frozenLast: true })).newlyUnlocked).toContain(
      'congelados-al-final',
    )
    expect(evaluateTrip(EMPTY_GAMIFICATION, facts({ participants: 2 })).newlyUnlocked).toContain(
      'compra-en-equipo',
    )
  })

  it('«100 tachados» when passing one hundred products in total', () => {
    const almost: Gamification = {
      ...EMPTY_GAMIFICATION,
      counters: { trips: 9, purchased: 95, noForgetting: 0 },
    }
    expect(evaluateTrip(almost, facts({ purchased: 4 })).newlyUnlocked).not.toContain(
      'cien-tachados',
    )
    expect(evaluateTrip(almost, facts({ purchased: 5 })).newlyUnlocked).toContain('cien-tachados')
  })

  describe('weekly streak', () => {
    it('starts at 1 with the first perfect trip', () => {
      const r = evaluateTrip(EMPTY_GAMIFICATION, facts())
      expect(r.next.streak).toBe(1)
      expect(r.next.lastPerfectWeek).toBe('2026-W50')
      expect(r.streakGrew).toBe(true)
    })

    it('two perfect trips in the same week count as one', () => {
      const first = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const second = evaluateTrip(first, facts({ endedAt: at(2026, 12, 11) }))
      expect(second.next.streak).toBe(1)
      expect(second.streakGrew).toBe(false)
    })

    it('the next week extends it and skipping a week resets it', () => {
      const w50 = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const w51 = evaluateTrip(w50, facts({ endedAt: at(2026, 12, 15) })).next
      expect(w51.streak).toBe(2)
      expect(w51.bestStreak).toBe(2)
      const w53 = evaluateTrip(w51, facts({ endedAt: at(2026, 12, 30) })).next
      expect(w53.streak).toBe(1)
      expect(w53.bestStreak).toBe(2)
    })

    it('a trip that is not perfect does not touch the streak', () => {
      const w50 = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const bad = evaluateTrip(w50, facts({ endedAt: at(2026, 12, 15), forgotten: 2, score: 60 }))
      expect(bad.next.streak).toBe(1)
      expect(bad.next.lastPerfectWeek).toBe('2026-W50')
    })
  })

  describe('records', () => {
    it('best score', () => {
      const r1 = evaluateTrip(EMPTY_GAMIFICATION, facts({ score: 80 }))
      expect(r1.newRecords).toContain('score')
      const r2 = evaluateTrip(r1.next, facts({ score: 70 }))
      expect(r2.newRecords).not.toContain('score')
      expect(r2.next.records.bestScore).toBe(80)
    })

    it('fastest trip by pace, only with 5 products or more', () => {
      const r1 = evaluateTrip(EMPTY_GAMIFICATION, facts({ durationMs: 1_000_000, purchased: 10 }))
      expect(r1.newRecords).toContain('fastest')
      // Longer in total but with a better pace (12 products in 1.1 Ms): a record.
      const r2 = evaluateTrip(r1.next, facts({ durationMs: 1_100_000, purchased: 12 }))
      expect(r2.newRecords).toContain('fastest')
      const tiny = evaluateTrip(r2.next, facts({ durationMs: 10_000, purchased: 3 }))
      expect(tiny.newRecords).not.toContain('fastest')
    })
  })
})

describe('activeStreak', () => {
  const meta: Gamification = { ...EMPTY_GAMIFICATION, streak: 3, lastPerfectWeek: '2026-W50' }

  it('valid this week and the next; after that it is lost', () => {
    expect(activeStreak(meta, at(2026, 12, 9))).toBe(3)
    expect(activeStreak(meta, at(2026, 12, 15))).toBe(3)
    expect(activeStreak(meta, at(2026, 12, 22))).toBe(0)
  })

  it('without perfect trips there is no streak', () => {
    expect(activeStreak(EMPTY_GAMIFICATION, at(2026, 12, 9))).toBe(0)
  })
})
