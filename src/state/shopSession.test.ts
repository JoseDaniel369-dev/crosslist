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

describe('sesión de compra (lista de ejemplo)', () => {
  const first = () => get().items[0]!

  it('al carro marca el producto, recuerda el precio y se deshace', () => {
    const { id, normName } = first()
    get().putInCart(id, 250)
    expect(status(id)).toBe('cart')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBe(250)
    expect(get().prices[normName]).toBe(250)

    get().undo()
    expect(status(id)).toBe('pending')
    expect(get().prices[normName]).not.toBe(250)
  })

  it('«no hay» y su deshacer', () => {
    const { id } = first()
    get().markMissing(id)
    expect(status(id)).toBe('missing')
    get().undo()
    expect(status(id)).toBe('pending')
  })

  it('reabrir devuelve a pendiente y se puede deshacer, recuperando el precio', () => {
    const { id } = first()
    get().putInCart(id, 199)
    get().reopen(id)
    expect(status(id)).toBe('pending')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBeNull()

    get().undo()
    expect(status(id)).toBe('cart')
    expect(get().items.find((it) => it.id === id)?.priceCents).toBe(199)
  })

  it('reabrir un pendiente no hace nada ni ensucia el deshacer', () => {
    get().reopen(first().id)
    expect(get().undoStack).toHaveLength(0)
  })

  it('saltar manda al final de la cola y se deshace', () => {
    const { id } = first()
    get().skip(id)
    expect(get().skipped).toEqual([id])
    get().undo()
    expect(get().skipped).toEqual([])
  })

  it('al carro un producto ya resuelto se ignora', () => {
    const { id } = first()
    get().putInCart(id, 100)
    const depth = get().undoStack.length
    get().putInCart(id, 100)
    expect(get().undoStack).toHaveLength(depth)
  })

  it('la pila de deshacer tiene tope', () => {
    for (const it of get().items) get().skip(it.id)
    for (let i = 0; i < 40; i++) get().skip(get().items[0]!.id)
    expect(get().undoStack.length).toBeLessThanOrEqual(30)
  })

  it('terminar la lista de ejemplo la reinicia', () => {
    get().putInCart(first().id, 100)
    get().finish()
    expect(get().items.every((it) => it.status === 'pending')).toBe(true)
    expect(get().undoStack).toHaveLength(0)
  })
})
