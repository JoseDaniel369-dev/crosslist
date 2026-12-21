import { describe, expect, it } from 'vitest'
import { MEMBER_COLORS } from '../data/memberColors'
import { cleanName, initialOf, nextColor } from './members'

describe('nextColor', () => {
  it('gives the first free color', () => {
    expect(nextColor([])).toBe(MEMBER_COLORS[0].value)
    expect(nextColor([MEMBER_COLORS[0].value])).toBe(MEMBER_COLORS[1].value)
  })

  it('ignores case and skips the used ones even if they are not consecutive', () => {
    expect(nextColor([MEMBER_COLORS[0].value.toUpperCase(), MEMBER_COLORS[2].value])).toBe(
      MEMBER_COLORS[1].value,
    )
  })

  it('with all of them used it starts again', () => {
    expect(nextColor(MEMBER_COLORS.map((c) => c.value))).toBe(MEMBER_COLORS[0].value)
  })
})

describe('initialOf', () => {
  it('takes the first letter in upper case', () => {
    expect(initialOf('ana')).toBe('A')
    expect(initialOf('  óscar')).toBe('Ó')
    expect(initialOf('3 gatos')).toBe('3')
  })

  it('without letters it gives a question mark', () => {
    expect(initialOf('')).toBe('?')
    expect(initialOf('  ')).toBe('?')
    expect(initialOf('!!')).toBe('?')
  })
})

describe('cleanName', () => {
  it('removes extra spaces', () => {
    expect(cleanName('  Ana   María ')).toBe('Ana María')
  })

  it('trims to the maximum and leaves no trailing space', () => {
    expect(cleanName('a'.repeat(40))).toHaveLength(30)
    expect(cleanName(`${'a'.repeat(29)} bbb`)).toBe('a'.repeat(29))
  })

  it('an empty name gives null', () => {
    expect(cleanName('   ')).toBeNull()
  })
})
