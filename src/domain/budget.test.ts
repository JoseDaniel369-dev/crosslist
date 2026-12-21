import { describe, expect, it } from 'vitest'
import { budgetStatus, crossedLevel, metBudget } from './budget'

describe('budgetStatus', () => {
  it('sin presupuesto no hay nivel', () => {
    expect(budgetStatus(500, null).level).toBe('none')
    expect(budgetStatus(500, 0).level).toBe('none')
  })

  it('verde hasta el 80 %, aviso desde el 80 % y lleno al 100 %', () => {
    expect(budgetStatus(7999, 10000).level).toBe('ok')
    expect(budgetStatus(8000, 10000).level).toBe('warn')
    expect(budgetStatus(9999, 10000).level).toBe('warn')
    expect(budgetStatus(10000, 10000).level).toBe('full')
  })

  it('calcula lo que queda y lo que te has pasado', () => {
    expect(budgetStatus(4000, 10000)).toMatchObject({ remainingCents: 6000, overCents: 0 })
    expect(budgetStatus(12500, 10000)).toMatchObject({ remainingCents: 0, overCents: 2500 })
    expect(budgetStatus(12500, 10000).ratio).toBeCloseTo(1.25)
  })
})

describe('crossedLevel', () => {
  it('avisa al cruzar el 80 % y el 100 % una sola vez', () => {
    expect(crossedLevel(7000, 8100, 10000)).toBe('warn')
    expect(crossedLevel(8100, 8500, 10000)).toBeNull()
    expect(crossedLevel(9500, 10100, 10000)).toBe('full')
    expect(crossedLevel(10100, 10500, 10000)).toBeNull()
  })

  it('cruzar los dos de golpe avisa del más alto', () => {
    expect(crossedLevel(5000, 11000, 10000)).toBe('full')
  })

  it('al bajar o sin presupuesto no avisa', () => {
    expect(crossedLevel(11000, 7000, 10000)).toBeNull()
    expect(crossedLevel(0, 9000, null)).toBeNull()
  })
})

describe('metBudget', () => {
  it('cumplido si no se pasa, null si no hay presupuesto', () => {
    expect(metBudget(10000, 10000)).toBe(true)
    expect(metBudget(10001, 10000)).toBe(false)
    expect(metBudget(500, null)).toBeNull()
  })
})
