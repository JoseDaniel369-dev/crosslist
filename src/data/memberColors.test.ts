import { describe, expect, it } from 'vitest'
import { MEMBER_COLORS } from './memberColors'

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
}

const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05)

describe('MEMBER_COLORS', () => {
  it.each(MEMBER_COLORS.map((c) => [c.name, c.value]))(
    '%s da al menos 4,5:1 con la inicial en blanco',
    (_name, value) => {
      expect(contrastWithWhite(value as string)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('repeats neither colors nor names', () => {
    expect(new Set(MEMBER_COLORS.map((c) => c.value)).size).toBe(MEMBER_COLORS.length)
    expect(new Set(MEMBER_COLORS.map((c) => c.name)).size).toBe(MEMBER_COLORS.length)
  })

  it('uses the format the rules require (#rrggbb)', () => {
    for (const c of MEMBER_COLORS) expect(c.value).toMatch(/^#[0-9a-f]{6}$/)
  })
})
