import { describe, expect, it } from 'vitest'
import { DEFAULT_SECTION_ORDER, SECTIONS, getSection } from './sections'

describe('sections', () => {
  it('tiene ids únicos', () => {
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length)
  })

  it('deja los congelados para el final, justo antes de "Otros"', () => {
    expect(DEFAULT_SECTION_ORDER.at(-1)).toBe('otros')
    expect(DEFAULT_SECTION_ORDER.at(-2)).toBe('congelados')
  })

  it('devuelve la sección pedida', () => {
    expect(getSection('lacteos-huevos').name).toBe('Lácteos y huevos')
  })
})
