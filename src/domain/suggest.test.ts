import { describe, expect, it } from 'vitest'
import { suggest } from './suggest'
import type { ProductMemory } from './types'

const product = (
  over: Partial<ProductMemory> & Pick<ProductMemory, 'normName'>,
): ProductMemory => ({
  displayName: over.normName,
  sectionId: 'otros',
  timesBought: 1,
  lastBoughtAt: null,
  prices: {},
  rank: {},
  ...over,
})

const none = new Set<string>()
const names = (q: string, history: ProductMemory[] = [], onList = none) =>
  suggest(q, history, onList).map((s) => s.name)

describe('suggest', () => {
  it('sin texto no sugiere nada', () => {
    expect(names('')).toEqual([])
    expect(names('   ')).toEqual([])
  })

  it('completa desde el diccionario por el principio del nombre', () => {
    const result = names('lech')
    expect(result).toContain('Leche')
    expect(result).toContain('Leche entera')
    expect(result.indexOf('Leche')).toBeLessThan(result.indexOf('Leche entera'))
  })

  it('ignora tildes y mayúsculas', () => {
    expect(names('PLATA')).toContain('Plátano')
    expect(names('cafe')).toContain('Café')
  })

  it('también encuentra por una palabra intermedia, detrás de las que empiezan por el texto', () => {
    const result = names('avena')
    expect(result.length).toBeGreaterThan(1)
    expect(result[0]).toBe('Avena')
    expect(result).toContain('Leche de avena')
  })

  it('lo que el hogar ya compró va primero, y lo más frecuente arriba', () => {
    const history = [
      product({ normName: 'leche de coco', displayName: 'Leche de coco', timesBought: 2 }),
      product({ normName: 'leche de tigre', displayName: 'Leche de tigre', timesBought: 9 }),
    ]
    const result = suggest('leche', history, none)
    expect(result.slice(0, 2).map((s) => s.name)).toEqual(['Leche de tigre', 'Leche de coco'])
    expect(result[0]?.source).toBe('history')
  })

  it('el historial manda sobre el diccionario si es el mismo producto', () => {
    const history = [
      product({ normName: 'leche', displayName: 'Leche del pueblo', sectionId: 'despensa' }),
    ]
    const leche = suggest('leche', history, none).filter((s) => s.name.includes('Leche'))[0]
    expect(leche).toMatchObject({
      name: 'Leche del pueblo',
      source: 'history',
      sectionId: 'despensa',
    })
  })

  it('no sugiere lo que ya está en la lista', () => {
    expect(names('leche', [], new Set(['leche']))).not.toContain('Leche')
  })

  it('respeta el límite y no repite', () => {
    const result = names('a')
    expect(result.length).toBeLessThanOrEqual(6)
    expect(new Set(result).size).toBe(result.length)
  })

  it('un texto sin coincidencias da lista vacía', () => {
    expect(names('xyzzyq')).toEqual([])
  })

  it('devuelve la sección para clasificar al instante', () => {
    expect(suggest('detergente', [], none)[0]).toMatchObject({
      name: 'Detergente',
      sectionId: 'limpieza',
    })
  })
})
