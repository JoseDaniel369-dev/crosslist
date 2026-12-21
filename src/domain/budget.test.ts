import { describe, expect, it } from 'vitest'
import { budgetStatus, crossedLevel, metBudget } from './budget'

describe('budgetStatus', () => {
  it('without a budget there is no level', () => {
    expect(budgetStatus(500, null).level).toBe('none')
    expect(budgetStatus(500, 0).level).toBe('none')
  })

  it('green up to 80 %, a warning from 80 % and full at 100 %', () => {
    expect(budgetStatus(7999, 10000).level).toBe('ok')
    expect(budgetStatus(8000, 10000).level).toBe('warn')
    expect(budgetStatus(9999, 10000).level).toBe('warn')
    expect(budgetStatus(10000, 10000).level).toBe('full')
  })

  it('computes what is left and how much you went over', () => {
    expect(budgetStatus(4000, 10000)).toMatchObject({ remainingCents: 6000, overCents: 0 })
    expect(budgetStatus(12500, 10000)).toMatchObject({ remainingCents: 0, overCents: 2500 })
    expect(budgetStatus(12500, 10000).ratio).toBeCloseTo(1.25)
  })
})

describe('crossedLevel', () => {
  it('warns when crossing 80 % and 100 % only once', () => {
    expect(crossedLevel(7000, 8100, 10000)).toBe('warn')
    expect(crossedLevel(8100, 8500, 10000)).toBeNull()
    expect(crossedLevel(9500, 10100, 10000)).toBe('full')
    expect(crossedLevel(10100, 10500, 10000)).toBeNull()
  })

  it('crossing both at once warns about the higher one', () => {
    expect(crossedLevel(5000, 11000, 10000)).toBe('full')
  })

  it('going down or without a budget does not warn', () => {
    expect(crossedLevel(11000, 7000, 10000)).toBeNull()
    expect(crossedLevel(0, 9000, null)).toBeNull()
  })
})

describe('metBudget', () => {
  it('met if not exceeded, null if there is no budget', () => {
    expect(metBudget(10000, 10000)).toBe(true)
    expect(metBudget(10001, 10000)).toBe(false)
    expect(metBudget(500, null)).toBeNull()
  })
})
