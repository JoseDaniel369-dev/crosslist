import { describe, expect, it } from 'vitest'
import { INVITE_REUSE_MS, INVITE_TTL_MS, isInviteReusable } from './invites'

const NOW = 1_800_000_000_000
const DAY = 24 * 60 * 60 * 1000

describe('isInviteReusable', () => {
  it('reutiliza una invitación reciente', () => {
    expect(isInviteReusable(NOW - DAY, NOW)).toBe(true)
    expect(isInviteReusable(NOW, NOW)).toBe(true)
  })

  it('renueva antes de que caduque, con un día de margen', () => {
    expect(INVITE_REUSE_MS).toBeLessThan(INVITE_TTL_MS)
    expect(isInviteReusable(NOW - 5 * DAY, NOW)).toBe(true)
    expect(isInviteReusable(NOW - 6 * DAY, NOW)).toBe(false)
    expect(isInviteReusable(NOW - 30 * DAY, NOW)).toBe(false)
  })

  it('no reutiliza códigos sin fecha ni con fecha en el futuro', () => {
    expect(isInviteReusable(null, NOW)).toBe(false)
    expect(isInviteReusable(NOW + DAY, NOW)).toBe(false)
  })
})
