import { describe, expect, it } from 'vitest'
import { DEFAULT_FLAP_BOX, planFlaps, splitInTwo, toFlapText } from './flapLayout'

const box = DEFAULT_FLAP_BOX
const trimmed = (rows: readonly string[]) => rows.map((r) => r.trimEnd()).filter(Boolean)

describe('toFlapText', () => {
  it('pasa a mayúsculas en español y limpia espacios', () => {
    expect(toFlapText('  plátanos   de canarias ')).toBe('PLÁTANOS DE CANARIAS')
    expect(toFlapText('jamón ibérico')).toBe('JAMÓN IBÉRICO')
  })
})

describe('splitInTwo', () => {
  it('corta por el espacio que equilibra las dos filas', () => {
    expect(splitInTwo('Leche entera')).toEqual(['LECHE', 'ENTERA'])
    expect(splitInTwo('Plátanos de Canarias')).toEqual(['PLÁTANOS', 'DE CANARIAS'])
    expect(splitInTwo('Aceite de oliva')).toEqual(['ACEITE', 'DE OLIVA'])
  })

  it('parte en dos una palabra muy larga y deja entera una corta', () => {
    expect(splitInTwo('Desodorante')).toEqual(['DESODO', 'RANTE'])
    expect(splitInTwo('Pan')).toEqual(['PAN'])
    expect(splitInTwo('')).toEqual([])
  })
})

describe('planFlaps', () => {
  it('siempre son 2 filas con el mismo número de paletas', () => {
    for (const name of ['Leche entera', 'Plátanos de Canarias', 'Pan', 'Detergente', '']) {
      const plan = planFlaps(name, box)
      expect(plan.rows).toHaveLength(2)
      expect(plan.rows.every((r) => r.length === plan.cols)).toBe(true)
    }
  })

  it('las paletas llenan el ancho y caben en el alto de la caja', () => {
    for (const name of ['Leche entera', 'Plátanos de Canarias', 'Aceite de oliva virgen extra']) {
      const plan = planFlaps(name, box)
      expect(plan.cols * plan.tileW + (plan.cols - 1) * box.gap).toBeCloseTo(box.width, 5)
      expect(2 * plan.tileH + box.rowGap).toBeLessThanOrEqual(box.height)
    }
  })

  it('el alto de paleta y la letra no cambian hasta 10 columnas', () => {
    const a = planFlaps('Leche entera', box)
    const b = planFlaps('Papel higiénico', box)
    expect(b.cols).toBe(10)
    expect(a.tileH).toBe(b.tileH)
    expect(a.fontSize).toBeCloseTo(b.fontSize, 5)
    // Con 12 columnas la paleta es más estrecha y la letra baja un poco para que quepa la M.
    expect(planFlaps('Plátanos de Canarias', box).fontSize).toBeLessThan(a.fontSize)
  })

  it('las columnas van por escalones', () => {
    expect(planFlaps('Leche entera', box).cols).toBe(8)
    expect(planFlaps('Plátanos de Canarias', box).cols).toBe(12)
    expect(planFlaps('Huevos L', box).cols).toBe(8)
  })

  it('un nombre corto va en una fila y uno largo en dos', () => {
    expect(trimmed(planFlaps('Huevos L', box).rows)).toEqual(['HUEVOS L'])
    expect(trimmed(planFlaps('Plátanos de Canarias', box).rows)).toEqual([
      'PLÁTANOS',
      'DE CANARIAS',
    ])
  })
})
