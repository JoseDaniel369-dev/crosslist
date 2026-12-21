import { describe, expect, it } from 'vitest'
import { DEFAULT_FLAP_BOX, planFlaps, splitInTwo, toFlapText } from './flapLayout'

const box = DEFAULT_FLAP_BOX
const trimmed = (rows: readonly string[]) => rows.map((r) => r.trimEnd()).filter(Boolean)

describe('toFlapText', () => {
  it('upper-cases in Spanish and trims spaces', () => {
    expect(toFlapText('  plátanos   de canarias ')).toBe('PLÁTANOS DE CANARIAS')
    expect(toFlapText('jamón ibérico')).toBe('JAMÓN IBÉRICO')
  })
})

describe('splitInTwo', () => {
  it('breaks at the space that balances both rows', () => {
    expect(splitInTwo('Leche entera')).toEqual(['LECHE', 'ENTERA'])
    expect(splitInTwo('Plátanos de Canarias')).toEqual(['PLÁTANOS', 'DE CANARIAS'])
    expect(splitInTwo('Aceite de oliva')).toEqual(['ACEITE', 'DE OLIVA'])
  })

  it('splits a very long word in two and keeps a short one whole', () => {
    expect(splitInTwo('Desodorante')).toEqual(['DESODO', 'RANTE'])
    expect(splitInTwo('Pan')).toEqual(['PAN'])
    expect(splitInTwo('')).toEqual([])
  })
})

describe('planFlaps', () => {
  it('always 2 rows with the same number of flaps', () => {
    for (const name of ['Leche entera', 'Plátanos de Canarias', 'Pan', 'Detergente', '']) {
      const plan = planFlaps(name, box)
      expect(plan.rows).toHaveLength(2)
      expect(plan.rows.every((r) => r.length === plan.cols)).toBe(true)
    }
  })

  it('the flaps fill the width and fit in the height of the box', () => {
    for (const name of ['Leche entera', 'Plátanos de Canarias', 'Aceite de oliva virgen extra']) {
      const plan = planFlaps(name, box)
      expect(plan.cols * plan.tileW + (plan.cols - 1) * box.gap).toBeCloseTo(box.width, 5)
      expect(2 * plan.tileH + box.rowGap).toBeLessThanOrEqual(box.height)
    }
  })

  it('flap height and letter size do not change up to 10 columns', () => {
    const a = planFlaps('Leche entera', box)
    const b = planFlaps('Papel higiénico', box)
    expect(b.cols).toBe(10)
    expect(a.tileH).toBe(b.tileH)
    expect(a.fontSize).toBeCloseTo(b.fontSize, 5)
    // With 12 columns the flap is narrower and the letter shrinks a little so the M fits.
    expect(planFlaps('Plátanos de Canarias', box).fontSize).toBeLessThan(a.fontSize)
  })

  it('columns go in steps', () => {
    expect(planFlaps('Leche entera', box).cols).toBe(8)
    expect(planFlaps('Plátanos de Canarias', box).cols).toBe(12)
    expect(planFlaps('Huevos L', box).cols).toBe(8)
  })

  it('a short name goes on one row and a long one on two', () => {
    expect(trimmed(planFlaps('Huevos L', box).rows)).toEqual(['HUEVOS L'])
    expect(trimmed(planFlaps('Plátanos de Canarias', box).rows)).toEqual([
      'PLÁTANOS',
      'DE CANARIAS',
    ])
  })
})
