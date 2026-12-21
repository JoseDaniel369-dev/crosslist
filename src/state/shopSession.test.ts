import { beforeEach, describe, expect, it } from 'vitest'
import { createDemoItems, createDemoPrices } from '../data/demoList'
import { useDemoSession } from './shopSession'

const get = () => useDemoSession.getState()
const status = (id: string) => get().items.find((it) => it.id === id)?.status

beforeEach(() => {
  useDemoSession.setState({
    items: createDemoItems(),
    prices: createDemoPrices(),
    skipped: [],
    focusId: null,
    undoStack: [],
  })
})

describe('shopping session (sample list)', () => {
  const first = () => get().items[0]!

  it('into the cart marks the product, remembers the price and can be undone', () => {
    const { id, normName } = first()
    get().putInCart(id, 250)
    expect(status(id)).toBe('cart')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBe(250)
    expect(get().prices[normName]).toBe(250)

    get().undo()
    expect(status(id)).toBe('pending')
    expect(get().prices[normName]).not.toBe(250)
  })

  it('«no hay» and its undo', () => {
    const { id } = first()
    get().markMissing(id)
    expect(status(id)).toBe('missing')
    get().undo()
    expect(status(id)).toBe('pending')
  })

  it('reopening returns it to pending and can be undone, recovering the price', () => {
    const { id } = first()
    get().putInCart(id, 199)
    get().reopen(id)
    expect(status(id)).toBe('pending')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBeNull()

    get().undo()
    expect(status(id)).toBe('cart')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBe(199)
  })

  it('reopening a pending product does nothing and leaves undo untouched', () => {
    get().reopen(first().id)
    expect(get().undoStack).toHaveLength(0)
  })

  it('skipping sends it to the end of the queue and can be undone', () => {
    const { id } = first()
    get().skip(id)
    expect(get().skipped).toEqual([id])
    get().undo()
    expect(get().skipped).toEqual([])
  })

  it('putting an already resolved product in the cart is ignored', () => {
    const { id } = first()
    get().putInCart(id, 100)
    const depth = get().undoStack.length
    get().putInCart(id, 100)
    expect(get().undoStack).toHaveLength(depth)
  })

  it('the undo stack has a cap', () => {
    for (const it of get().items) get().skip(it.id)
    for (let i = 0; i < 40; i++) get().skip(get().items[0]!.id)
    expect(get().undoStack.length).toBeLessThanOrEqual(30)
  })

  it('finishing the sample list resets it', () => {
    get().putInCart(first().id, 100)
    get().finish()
    expect(get().items.every((it) => it.status === 'pending')).toBe(true)
    expect(get().undoStack).toHaveLength(0)
  })
})

describe('partial quantities (sample list)', () => {
  const withQty = () => get().items.find((it) => (it.qty ?? 1) > 1)!

  it('putting in less than requested leaves a partial purchase and can be undone', () => {
    const { id, qty } = withQty()
    get().putInCart(id, 100, qty! - 1)
    const item = get().items.find((it) => it.id === id)!
    expect(item.status).toBe('cart')
    expect(item.qtyInCart).toBe(qty! - 1)

    get().undo()
    const back = get().items.find((it) => it.id === id)!
    expect(back.status).toBe('pending')
    expect(back.qtyInCart).toBeNull()
  })

  it('putting in all of them (or more) is not partial', () => {
    const { id, qty } = withQty()
    get().putInCart(id, 100, qty!)
    expect(get().items.find((it) => it.id === id)?.qtyInCart).toBeNull()
  })

  it('a single requested unit is never partial', () => {
    const single = get().items.find((it) => (it.qty ?? 1) === 1)!
    get().putInCart(single.id, 100, 1)
    expect(get().items.find((it) => it.id === single.id)?.qtyInCart).toBeNull()
  })

  it('reopening clears the partial quantity', () => {
    const { id, qty } = withQty()
    get().putInCart(id, 100, 1)
    get().reopen(id)
    const item = get().items.find((it) => it.id === id)!
    expect(item.status).toBe('pending')
    expect(item.qtyInCart).toBeNull()
    expect(qty).toBeGreaterThan(1)
  })
})
