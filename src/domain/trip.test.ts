import { describe, expect, it } from 'vitest'
import { makeItem } from './testItems'
import { summarizeTrip, tripIdFor } from './trip'

const NOW = 10_000

describe('summarizeTrip', () => {
  const items = [
    makeItem({
      id: 'b',
      normName: 'pan',
      status: 'cart',
      checkedAt: 300,
      checkedBy: 'bob',
      priceCents: 100,
      qty: 2,
    }),
    makeItem({
      id: 'a',
      normName: 'leche',
      status: 'cart',
      checkedAt: 200,
      checkedBy: 'ana',
      priceCents: 115,
    }),
    makeItem({ id: 'c', normName: 'queso', status: 'missing', checkedAt: 250, checkedBy: 'ana' }),
    makeItem({ id: 'd', normName: 'huevo' }),
  ]

  it('ordena la secuencia por la hora de tachado', () => {
    expect(summarizeTrip(items, NOW).sequence).toEqual([
      { normName: 'leche', at: 200, by: 'ana' },
      { normName: 'pan', at: 300, by: 'bob' },
    ])
  })

  it('separa lo comprado, lo que no había y lo pendiente', () => {
    const s = summarizeTrip(items, NOW)
    expect(s.purchased.map((i) => i.id)).toEqual(['a', 'b'])
    expect(s.notFound.map((i) => i.id)).toEqual(['c'])
    expect(s.missing).toEqual(['queso'])
  })

  it('suma el total con precio × cantidad', () => {
    expect(summarizeTrip(items, NOW).totalCents).toBe(115 + 200)
  })

  it('empieza en el primer tachado y acaba ahora', () => {
    const s = summarizeTrip(items, NOW)
    expect(s.startedAt).toBe(200)
    expect(s.endedAt).toBe(NOW)
  })

  it('lista a los participantes sin repetir', () => {
    expect(summarizeTrip(items, NOW).participants.sort()).toEqual(['ana', 'bob'])
  })

  it('sin nada resuelto, empieza ahora y no hay participantes', () => {
    const s = summarizeTrip([makeItem({ id: 'x' })], NOW)
    expect(s).toMatchObject({ startedAt: NOW, participants: [], sequence: [], totalCents: 0 })
  })
})

describe('tripIdFor', () => {
  it('es el mismo para los mismos productos, en cualquier orden', () => {
    const a = tripIdFor([{ id: 'x1' }, { id: 'y2' }, { id: 'z3' }])
    const b = tripIdFor([{ id: 'z3' }, { id: 'x1' }, { id: 'y2' }])
    expect(a).toBe(b)
  })

  it('cambia si cambia un solo producto', () => {
    expect(tripIdFor([{ id: 'x1' }, { id: 'y2' }])).not.toBe(
      tripIdFor([{ id: 'x1' }, { id: 'y3' }]),
    )
    expect(tripIdFor([{ id: 'x1' }])).not.toBe(tripIdFor([{ id: 'x1' }, { id: 'y2' }]))
  })

  it('es un id válido de Firestore (sin barras, corto y estable)', () => {
    const id = tripIdFor(Array.from({ length: 300 }, (_, i) => ({ id: 'producto-' + i })))
    expect(id).toMatch(/^c[0-9a-z]+$/)
    expect(id.length).toBeLessThan(20)
  })
})
