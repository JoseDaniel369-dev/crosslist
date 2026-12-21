import { describe, expect, it } from 'vitest'
import { DEFAULT_SECTION_ORDER, SECTIONS, getSection } from './sections'

describe('sections', () => {
  it('has unique ids', () => {
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length)
  })

  it('leaves frozen food for the end, right before "Otros"', () => {
    expect(DEFAULT_SECTION_ORDER.at(-1)).toBe('otros')
    expect(DEFAULT_SECTION_ORDER.at(-2)).toBe('congelados')
  })

  it('returns the requested section', () => {
    expect(getSection('lacteos-huevos').name).toBe('Lácteos y huevos')
  })
})
