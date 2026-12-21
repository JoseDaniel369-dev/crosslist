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
  it('minutes and seconds, and hours when needed', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(247_000)).toBe('4:07')
    expect(formatClock(3_847_000)).toBe('1:04:07')
  })

  it('a negative time stays at zero', () => {
    expect(formatClock(-5000)).toBe('0:00')
  })
})

describe('formatDuration', () => {
  it('seconds, minutes and hours', () => {
    expect(formatDuration(45_000)).toBe('45 s')
    expect(formatDuration(23 * 60_000)).toBe('23 min')
    expect(formatDuration(65 * 60_000)).toBe('1 h 05 min')
  })

  it('rounds to the nearest minute', () => {
    expect(formatDuration(89_000)).toBe('1 min')
    expect(formatDuration(59 * 60_000 + 40_000)).toBe('1 h 00 min')
  })
})

describe('pace and time left', () => {
  it('there is no pace with few products or little time', () => {
    expect(paceMsPerItem(120_000, 2)).toBeNull()
    expect(paceMsPerItem(20_000, 5)).toBeNull()
  })

  it('extrapolates with the pace of this trip', () => {
    expect(paceMsPerItem(300_000, 5)).toBe(60_000)
    expect(remainingMs(300_000, 5, 10)).toBe(600_000)
    expect(remainingMs(300_000, 5, 0)).toBe(0)
    expect(remainingMs(300_000, 2, 10)).toBeNull()
  })

  it('the time left is written in minutes with a minimum of one', () => {
    expect(formatRemaining(600_000)).toBe('~10 min')
    expect(formatRemaining(10_000)).toBe('~1 min')
  })
})

describe('tripStart', () => {
  const now = 1_700_000_000_000
  it('uses the saved start if it is recent', () => {
    expect(tripStart(now - 600_000, now - 100_000, now)).toBe(now - 600_000)
  })

  it('if the saved one is from another day or in the future, falls back to the first cross-off', () => {
    expect(tripStart(now - MAX_TRIP_MS - 1, now - 100_000, now)).toBe(now - 100_000)
    expect(tripStart(now + 5000, null, now)).toBeNull()
  })

  it('with nothing saved and no cross-offs, it has not started', () => {
    expect(tripStart(null, null, now)).toBeNull()
  })
})
