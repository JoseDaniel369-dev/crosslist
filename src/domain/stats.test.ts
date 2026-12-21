import { describe, expect, it } from 'vitest'
import {
  averageSpend,
  monthKey,
  recentTrips,
  spendByMonth,
  spendByStore,
  topProducts,
  tripDateBlock,
  tripProducts,
} from './stats'
import type { Trip } from './types'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()

const trip = (over: Partial<Trip> & { id: string }): Trip => ({
  storeId: 'principal',
  startedAt: 0,
  endedAt: at(2026, 12, 1),
  participants: [],
  sequence: [],
  missing: [],
  totalCents: 1000,
  budgetCents: null,
  score: null,
  backtracks: null,
  forgotten: null,
  ...over,
})

const step = (normName: string) => ({ normName, at: 0, by: 'u' })

describe('spendByMonth', () => {
  it('devuelve los últimos meses en orden con ceros donde no hubo compras', () => {
    const now = at(2026, 12, 18)
    const result = spendByMonth(
      [
        trip({ id: 'a', endedAt: at(2026, 12, 2), totalCents: 3000 }),
        trip({ id: 'b', endedAt: at(2026, 12, 10), totalCents: 2000 }),
        trip({ id: 'c', endedAt: at(2026, 10, 5), totalCents: 4000 }),
        trip({ id: 'd', endedAt: at(2025, 1, 5), totalCents: 9999 }),
      ],
      now,
      3,
    )
    expect(result.map((m) => m.key)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(result.map((m) => m.totalCents)).toEqual([4000, 0, 5000])
    expect(result[2]!.trips).toBe(2)
  })

  it('cruza bien el cambio de año', () => {
    const result = spendByMonth([], at(2026, 2, 10), 4)
    expect(result.map((m) => m.key)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('ignora las compras sin cerrar', () => {
    const result = spendByMonth([trip({ id: 'x', endedAt: null })], at(2026, 12, 18), 1)
    expect(result[0]!.totalCents).toBe(0)
  })
})

describe('spendByStore, media y recientes', () => {
  const trips = [
    trip({ id: 'a', storeId: 's1', totalCents: 1000, endedAt: at(2026, 12, 1) }),
    trip({ id: 'b', storeId: 's2', totalCents: 5000, endedAt: at(2026, 12, 5) }),
    trip({ id: 'c', storeId: 's1', totalCents: 2500, endedAt: at(2026, 12, 9) }),
  ]
  it('agrupa por tienda de mayor a menor gasto', () => {
    expect(spendByStore(trips)).toEqual([
      { storeId: 's2', totalCents: 5000, trips: 1 },
      { storeId: 's1', totalCents: 3500, trips: 2 },
    ])
  })
  it('media redondeada y null sin compras', () => {
    expect(averageSpend(trips)).toBe(2833)
    expect(averageSpend([])).toBeNull()
  })
  it('las recientes van de la última a la primera', () => {
    expect(recentTrips(trips).map((t) => t.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('productos', () => {
  const trips = [
    trip({ id: 'a', sequence: [step('leche'), step('pan'), step('leche')] }),
    trip({ id: 'b', sequence: [step('leche'), step('huevos')] }),
    trip({ id: 'c', sequence: [step('pan')] }),
  ]
  it('cuenta una vez por compra y ordena por frecuencia', () => {
    expect(topProducts(trips, 2)).toEqual([
      { normName: 'leche', count: 2 },
      { normName: 'pan', count: 2 },
    ])
  })
  it('productos de una compra sin repetidos y en orden', () => {
    expect(tripProducts(trips[0]!)).toEqual(['leche', 'pan'])
  })
  it('la clave de mes usa la hora local', () => {
    expect(monthKey(at(2026, 3, 31))).toBe('2026-03')
  })
  it('el bloque de fecha da día y mes corto con mayúscula, en hora local', () => {
    expect(tripDateBlock(at(2026, 12, 13))).toEqual({
      day: '13',
      month: 'Dic',
      weekday: 'Domingo',
    })
    expect(tripDateBlock(at(2026, 3, 1))).toEqual({ day: '1', month: 'Mar', weekday: 'Domingo' })
  })
})
