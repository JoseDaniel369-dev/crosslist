import { describe, expect, it } from 'vitest'
import { MEMBER_COLORS } from '../data/memberColors'
import { cleanName, initialOf, nextColor } from './members'

describe('nextColor', () => {
  it('da el primer color libre', () => {
    expect(nextColor([])).toBe(MEMBER_COLORS[0].value)
    expect(nextColor([MEMBER_COLORS[0].value])).toBe(MEMBER_COLORS[1].value)
  })

  it('ignora mayúsculas y salta los usados aunque no sean consecutivos', () => {
    expect(nextColor([MEMBER_COLORS[0].value.toUpperCase(), MEMBER_COLORS[2].value])).toBe(
      MEMBER_COLORS[1].value,
    )
  })

  it('con todos usados vuelve a empezar', () => {
    expect(nextColor(MEMBER_COLORS.map((c) => c.value))).toBe(MEMBER_COLORS[0].value)
  })
})

describe('initialOf', () => {
  it('toma la primera letra en mayúscula', () => {
    expect(initialOf('ana')).toBe('A')
    expect(initialOf('  óscar')).toBe('Ó')
    expect(initialOf('3 gatos')).toBe('3')
  })

  it('sin letras da una interrogación', () => {
    expect(initialOf('')).toBe('?')
    expect(initialOf('  ')).toBe('?')
    expect(initialOf('!!')).toBe('?')
  })
})

describe('cleanName', () => {
  it('quita espacios de más', () => {
    expect(cleanName('  Ana   María ')).toBe('Ana María')
  })

  it('recorta al máximo y no deja un espacio al final', () => {
    expect(cleanName('a'.repeat(40))).toHaveLength(30)
    expect(cleanName(`${'a'.repeat(29)} bbb`)).toBe('a'.repeat(29))
  })

  it('un nombre vacío da null', () => {
    expect(cleanName('   ')).toBeNull()
  })
})
