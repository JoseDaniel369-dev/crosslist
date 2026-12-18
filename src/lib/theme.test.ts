import { describe, expect, it } from 'vitest'
import { themeAttributes } from './theme'

describe('themeAttributes', () => {
  it('el tema del sistema no fuerza ningún atributo', () => {
    expect(themeAttributes({ theme: 'system', contrast: false })).toEqual({
      theme: null,
      contrast: null,
    })
  })

  it('claro y oscuro se fuerzan, y el alto contraste va aparte', () => {
    expect(themeAttributes({ theme: 'dark', contrast: false }).theme).toBe('dark')
    expect(themeAttributes({ theme: 'light', contrast: true })).toEqual({
      theme: 'light',
      contrast: 'high',
    })
    expect(themeAttributes({ theme: 'system', contrast: true }).contrast).toBe('high')
  })
})
