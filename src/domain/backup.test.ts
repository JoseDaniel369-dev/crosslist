import { describe, expect, it } from 'vitest'
import { backupFileName, buildBackup, parseBackup } from './backup'
import type { ProductMemory, Store, Trip } from './types'

const store: Store = {
  id: 'principal',
  name: 'Mi súper',
  sectionOrder: ['frutas-verduras', 'otros'],
}
const product: ProductMemory = {
  normName: 'leche',
  displayName: 'Leche',
  sectionId: 'lacteos-huevos',
  timesBought: 4,
  lastBoughtAt: 1_700_000_000_000,
  prices: { principal: { lastCents: 95, prevCents: 90, at: 1_700_000_000_000 } },
  rank: { principal: 0.4 },
}
const trip: Trip = {
  id: 't1',
  storeId: 'principal',
  startedAt: 1_700_000_000_000,
  endedAt: 1_700_000_900_000,
  participants: ['uid-secreto'],
  sequence: [{ normName: 'leche', at: 1_700_000_100_000, by: 'uid-secreto' }],
  missing: ['pan'],
  totalCents: 1234,
  budgetCents: 2000,
  score: 88,
  backtracks: 0,
  forgotten: 0,
}
const source = {
  householdName: 'Casa',
  stores: [store],
  products: [product],
  templates: [{ id: 'x', name: 'Barbacoa', items: [{ name: 'Carbón', qty: 2, unit: null }] }],
  trips: [trip, { ...trip, id: 'abierta', endedAt: null }],
}

describe('buildBackup', () => {
  it('no incluye identificadores de personas ni compras sin cerrar', () => {
    const backup = buildBackup(source, 1_700_001_000_000)
    expect(JSON.stringify(backup)).not.toContain('uid-secreto')
    expect(backup.trips.map((t) => t.id)).toEqual(['t1'])
    expect(backup.templates[0]).toEqual({ name: 'Barbacoa', items: source.templates[0]!.items })
  })

  it('el nombre del archivo lleva la fecha', () => {
    expect(backupFileName(new Date(2026, 11, 8, 10).getTime())).toBe(
      'crosslist-copia-2026-12-08.json',
    )
  })
})

describe('parseBackup', () => {
  const valid = JSON.stringify(buildBackup(source, 1))

  it('vuelve a leer lo que exporta', () => {
    const result = parseBackup(valid)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.stores[0]!.name).toBe('Mi súper')
    expect(result.backup.products[0]).toEqual(product)
    expect(result.backup.trips[0]!.totalCents).toBe(1234)
    // Las secciones que faltaban en la tienda se completan al final.
    expect(result.backup.stores[0]!.sectionOrder.length).toBeGreaterThan(2)
  })

  it('rechaza lo que no es una copia de CrossList', () => {
    expect(parseBackup('esto no es json').ok).toBe(false)
    expect(parseBackup('{"app":"otra","version":1}').ok).toBe(false)
    expect(parseBackup('[]').ok).toBe(false)
    expect(parseBackup('{"app":"crosslist","version":99}')).toMatchObject({ ok: false })
  })

  it('rechaza una copia vacía', () => {
    expect(parseBackup('{"app":"crosslist","version":1}')).toEqual({
      ok: false,
      reason: 'La copia no contiene datos.',
    })
  })

  it('descarta entradas rotas y ajusta los valores a los límites', () => {
    const dirty = {
      app: 'crosslist',
      version: 1,
      stores: [{ id: 'a/b', name: 'mal id' }, { id: 'ok', name: 'x'.repeat(100) }, 7],
      products: [
        { normName: 'sal', displayName: 'Sal', timesBought: 9_999_999, sectionId: 'inventada' },
        { displayName: 'sin normName' },
      ],
      trips: [
        { id: 't', storeId: 's', startedAt: 1, endedAt: 2, totalCents: -5, score: 400 },
        { id: 'sin-fechas', storeId: 's', totalCents: 1 },
      ],
    }
    const result = parseBackup(JSON.stringify(dirty))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.stores).toHaveLength(1)
    expect(result.backup.stores[0]!.name).toHaveLength(40)
    expect(result.backup.products).toHaveLength(1)
    expect(result.backup.products[0]).toMatchObject({ timesBought: 100_000, sectionId: 'otros' })
    expect(result.backup.trips).toHaveLength(1)
    expect(result.backup.trips[0]).toMatchObject({ totalCents: 0, score: 100 })
  })

  it('un archivo enorme se rechaza sin leerlo', () => {
    expect(parseBackup('x'.repeat(6 * 1024 * 1024))).toMatchObject({ ok: false })
  })
})
