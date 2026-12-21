import { describe, expect, it } from 'vitest'
import { countLabel } from './plural'

describe('countLabel', () => {
  it('usa el singular solo con 1', () => {
    expect(countLabel(1, 'producto', 'productos')).toBe('1 producto')
    expect(countLabel(2, 'producto', 'productos')).toBe('2 productos')
    expect(countLabel(0, 'producto', 'productos')).toBe('0 productos')
  })

  it('admite palabras compuestas', () => {
    expect(countLabel(1, 'compra nueva', 'compras nuevas')).toBe('1 compra nueva')
  })
})
