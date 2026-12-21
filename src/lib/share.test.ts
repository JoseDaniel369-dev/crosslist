import { describe, expect, it } from 'vitest'
import { inviteMessage, inviteUrl, plainShareText } from './share'

describe('share', () => {
  it('builds the invite link without double slashes', () => {
    expect(inviteUrl('https://crosslist.app', 'abc')).toBe('https://crosslist.app/unirse/abc')
    expect(inviteUrl('https://crosslist.app/', 'abc')).toBe('https://crosslist.app/unirse/abc')
  })

  it('the message says who invites and to which household', () => {
    expect(inviteMessage('Ana', 'Casa')).toContain('Ana te invita a «Casa»')
  })

  it('when copying, the link goes on a separate line', () => {
    expect(plainShareText({ text: 'Hola', url: 'https://x.es' })).toBe('Hola\nhttps://x.es')
    expect(plainShareText({ text: 'Hola' })).toBe('Hola')
  })
})
