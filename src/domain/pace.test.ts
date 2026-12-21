import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDuration,
  formatRemaining,
  MAX_TRIP_MS,
  paceMsPerItem,
  remainingMs,
  tripStart,
} from './pace'

describe('formatClock', () => {
  it('minutos y segundos, y horas si hace falta', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(247_000)).toBe('4:07')
    expect(formatClock(3_847_000)).toBe('1:04:07')
  })

  it('un tiempo negativo se queda en cero', () => {
    expect(formatClock(-5000)).toBe('0:00')
  })
})

describe('formatDuration', () => {
  it('segundos, minutos y horas', () => {
    expect(formatDuration(45_000)).toBe('45 s')
    expect(formatDuration(23 * 60_000)).toBe('23 min')
    expect(formatDuration(65 * 60_000)).toBe('1 h 05 min')
  })

  it('redondea al minuto más cercano', () => {
    expect(formatDuration(89_000)).toBe('1 min')
    expect(formatDuration(59 * 60_000 + 40_000)).toBe('1 h 00 min')
  })
})

describe('ritmo y tiempo restante', () => {
  it('no hay ritmo con pocos productos o poco tiempo', () => {
    expect(paceMsPerItem(120_000, 2)).toBeNull()
    expect(paceMsPerItem(20_000, 5)).toBeNull()
  })

  it('extrapola con el ritmo de esta compra', () => {
    expect(paceMsPerItem(300_000, 5)).toBe(60_000)
    expect(remainingMs(300_000, 5, 10)).toBe(600_000)
    expect(remainingMs(300_000, 5, 0)).toBe(0)
    expect(remainingMs(300_000, 2, 10)).toBeNull()
  })

  it('el restante se escribe en minutos con un mínimo de uno', () => {
    expect(formatRemaining(600_000)).toBe('~10 min')
    expect(formatRemaining(10_000)).toBe('~1 min')
  })
})

describe('tripStart', () => {
  const now = 1_700_000_000_000
  it('usa el inicio guardado si es reciente', () => {
    expect(tripStart(now - 600_000, now - 100_000, now)).toBe(now - 600_000)
  })

  it('si el guardado es de otro día o futuro, cae al primer tachado', () => {
    expect(tripStart(now - MAX_TRIP_MS - 1, now - 100_000, now)).toBe(now - 100_000)
    expect(tripStart(now + 5000, null, now)).toBeNull()
  })

  it('sin nada guardado ni tachados, no ha empezado', () => {
    expect(tripStart(null, null, now)).toBeNull()
  })
})
