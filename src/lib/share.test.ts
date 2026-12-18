import { describe, expect, it } from 'vitest'
import { inviteMessage, inviteUrl, plainShareText } from './share'

describe('share', () => {
  it('construye el enlace de invitación sin barras dobles', () => {
    expect(inviteUrl('https://crosslist.app', 'abc')).toBe('https://crosslist.app/unirse/abc')
    expect(inviteUrl('https://crosslist.app/', 'abc')).toBe('https://crosslist.app/unirse/abc')
  })

  it('el mensaje dice quién invita y a qué hogar', () => {
    expect(inviteMessage('Ana', 'Casa')).toContain('Ana te invita a «Casa»')
  })

  it('al copiar, el enlace va en una línea aparte', () => {
    expect(plainShareText({ text: 'Hola', url: 'https://x.es' })).toBe('Hola\nhttps://x.es')
    expect(plainShareText({ text: 'Hola' })).toBe('Hola')
  })
})
