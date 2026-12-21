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

// Lunes 7 de diciembre de 2026 a mediodía (hora local).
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
  it('semana ISO en hora local, con la semana empezando en lunes', () => {
    expect(weekKey(at(2026, 12, 7))).toBe('2026-W50') // lunes
    expect(weekKey(at(2026, 12, 13))).toBe('2026-W50') // domingo
    expect(weekKey(at(2026, 12, 14))).toBe('2026-W51')
  })

  it('el jueves decide el año: finales de diciembre y principios de enero', () => {
    expect(weekKey(at(2026, 12, 31))).toBe('2026-W53')
    expect(weekKey(at(2027, 1, 1))).toBe('2026-W53')
    expect(weekKey(at(2027, 1, 4))).toBe('2027-W01')
  })
})

describe('previousWeek', () => {
  it('resta una semana, también al cambiar de año', () => {
    expect(previousWeek('2026-W50')).toBe('2026-W49')
    expect(previousWeek('2027-W01')).toBe('2026-W53')
    expect(previousWeek('2026-W01')).toBe('2025-W52')
  })
})

describe('evaluateTrip', () => {
  it('la primera compra suma contadores y desbloquea «Primera compra»', () => {
    const r = evaluateTrip(EMPTY_GAMIFICATION, facts())
    expect(r.next.counters).toEqual({ trips: 1, purchased: 10, noForgetting: 1 })
    expect(r.newlyUnlocked).toContain('primera-compra')
    expect(r.next.unlocked['primera-compra']).toBe(facts().endedAt)
  })

  it('un logro ya desbloqueado no vuelve a salir', () => {
    const first = evaluateTrip(EMPTY_GAMIFICATION, facts())
    const second = evaluateTrip(first.next, facts({ endedAt: at(2026, 12, 10) }))
    expect(second.newlyUnlocked).not.toContain('primera-compra')
    expect(second.next.unlocked['primera-compra']).toBe(facts().endedAt)
  })

  it('«Sin olvidos ×5» al quinto viaje sin pendientes', () => {
    let meta: Gamification = EMPTY_GAMIFICATION
    for (let i = 0; i < 4; i++) meta = evaluateTrip(meta, facts()).next
    expect(meta.unlocked['sin-olvidos-5']).toBeUndefined()
    // Un viaje con olvidos no suma.
    meta = evaluateTrip(meta, facts({ forgotten: 1, score: 70 })).next
    expect(meta.counters.noForgetting).toBe(4)
    const fifth = evaluateTrip(meta, facts())
    expect(fifth.newlyUnlocked).toContain('sin-olvidos-5')
  })

  it('«Ruta perfecta» exige 5 productos, 3 secciones y ninguna vuelta atrás', () => {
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

  it('presupuesto cumplido, congelados al final y compra en equipo', () => {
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

  it('«100 tachados» al pasar de cien productos en total', () => {
    const almost: Gamification = {
      ...EMPTY_GAMIFICATION,
      counters: { trips: 9, purchased: 95, noForgetting: 0 },
    }
    expect(evaluateTrip(almost, facts({ purchased: 4 })).newlyUnlocked).not.toContain(
      'cien-tachados',
    )
    expect(evaluateTrip(almost, facts({ purchased: 5 })).newlyUnlocked).toContain('cien-tachados')
  })

  describe('racha semanal', () => {
    it('empieza en 1 con la primera compra perfecta', () => {
      const r = evaluateTrip(EMPTY_GAMIFICATION, facts())
      expect(r.next.streak).toBe(1)
      expect(r.next.lastPerfectWeek).toBe('2026-W50')
      expect(r.streakGrew).toBe(true)
    })

    it('dos compras perfectas en la misma semana cuentan una', () => {
      const first = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const second = evaluateTrip(first, facts({ endedAt: at(2026, 12, 11) }))
      expect(second.next.streak).toBe(1)
      expect(second.streakGrew).toBe(false)
    })

    it('la semana siguiente la alarga y saltarse una semana la reinicia', () => {
      const w50 = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const w51 = evaluateTrip(w50, facts({ endedAt: at(2026, 12, 15) })).next
      expect(w51.streak).toBe(2)
      expect(w51.bestStreak).toBe(2)
      const w53 = evaluateTrip(w51, facts({ endedAt: at(2026, 12, 30) })).next
      expect(w53.streak).toBe(1)
      expect(w53.bestStreak).toBe(2)
    })

    it('una compra no perfecta no toca la racha', () => {
      const w50 = evaluateTrip(EMPTY_GAMIFICATION, facts()).next
      const bad = evaluateTrip(w50, facts({ endedAt: at(2026, 12, 15), forgotten: 2, score: 60 }))
      expect(bad.next.streak).toBe(1)
      expect(bad.next.lastPerfectWeek).toBe('2026-W50')
    })
  })

  describe('récords', () => {
    it('mejor puntuación', () => {
      const r1 = evaluateTrip(EMPTY_GAMIFICATION, facts({ score: 80 }))
      expect(r1.newRecords).toContain('score')
      const r2 = evaluateTrip(r1.next, facts({ score: 70 }))
      expect(r2.newRecords).not.toContain('score')
      expect(r2.next.records.bestScore).toBe(80)
    })

    it('compra más rápida por ritmo, solo con 5 productos o más', () => {
      const r1 = evaluateTrip(EMPTY_GAMIFICATION, facts({ durationMs: 1_000_000, purchased: 10 }))
      expect(r1.newRecords).toContain('fastest')
      // Más larga en total pero con mejor ritmo (12 productos en 1,1 Ms): récord.
      const r2 = evaluateTrip(r1.next, facts({ durationMs: 1_100_000, purchased: 12 }))
      expect(r2.newRecords).toContain('fastest')
      const tiny = evaluateTrip(r2.next, facts({ durationMs: 10_000, purchased: 3 }))
      expect(tiny.newRecords).not.toContain('fastest')
    })
  })
})

describe('activeStreak', () => {
  const meta: Gamification = { ...EMPTY_GAMIFICATION, streak: 3, lastPerfectWeek: '2026-W50' }

  it('vale esta semana y la siguiente; después se ha perdido', () => {
    expect(activeStreak(meta, at(2026, 12, 9))).toBe(3)
    expect(activeStreak(meta, at(2026, 12, 15))).toBe(3)
    expect(activeStreak(meta, at(2026, 12, 22))).toBe(0)
  })

  it('sin compras perfectas no hay racha', () => {
    expect(activeStreak(EMPTY_GAMIFICATION, at(2026, 12, 9))).toBe(0)
  })
})
