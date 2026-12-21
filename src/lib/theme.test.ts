import { describe, expect, it } from 'vitest'
import { themeAttributes } from './theme'

describe('themeAttributes', () => {
  it('the system theme forces no attribute', () => {
    expect(themeAttributes({ theme: 'system', contrast: false })).toEqual({
      theme: null,
      contrast: null,
    })
  })

  it('light and dark are forced, and high contrast is separate', () => {
    expect(themeAttributes({ theme: 'dark', contrast: false }).theme).toBe('dark')
    expect(themeAttributes({ theme: 'light', contrast: true })).toEqual({
      theme: 'light',
      contrast: 'high',
    })
    expect(themeAttributes({ theme: 'system', contrast: true }).contrast).toBe('high')
  })
})
