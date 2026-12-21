import { describe, expect, it } from 'vitest'
import {
  canAddStore,
  canDeleteStore,
  DEFAULT_STORE_ID,
  MAX_STORES,
  pickActiveStore,
  sortStores,
  uniqueStoreName,
} from './stores'
import type { Store } from './types'

const store = (id: string, name = id): Store => ({ id, name, sectionOrder: [] })

describe('pickActiveStore', () => {
  it('without stores there is no active one', () => {
    expect(pickActiveStore([], 'x')).toBeNull()
  })

  it('respects the chosen one if it exists', () => {
    const stores = [store('principal'), store('lidl', 'Lidl')]
    expect(pickActiveStore(stores, 'lidl')?.id).toBe('lidl')
  })

  it('if the chosen one no longer exists, goes back to the usual one', () => {
    const stores = [store('lidl', 'Lidl'), store(DEFAULT_STORE_ID, 'Mi súper')]
    expect(pickActiveStore(stores, 'borrada')?.id).toBe(DEFAULT_STORE_ID)
  })

  it('without the usual one, the first by name', () => {
    const stores = [store('b', 'Mercadona'), store('a', 'Aldi')]
    expect(pickActiveStore(stores, null)?.id).toBe('a')
  })
})

describe('sortStores', () => {
  it('sorts ignoring accents and case and does not touch the original', () => {
    const stores = [store('1', 'lidl'), store('2', 'Ahorramás'), store('3', 'Carrefour')]
    expect(sortStores(stores).map((s) => s.name)).toEqual(['Ahorramás', 'Carrefour', 'lidl'])
    expect(stores[0]!.name).toBe('lidl')
  })
})

describe('limits', () => {
  it('the only store cannot be deleted', () => {
    expect(canDeleteStore([store('a')])).toBe(false)
    expect(canDeleteStore([store('a'), store('b')])).toBe(true)
  })

  it('there is a cap on stores', () => {
    const many = Array.from({ length: MAX_STORES }, (_, i) => store(String(i)))
    expect(canAddStore(many.slice(0, -1))).toBe(true)
    expect(canAddStore(many)).toBe(false)
  })
})

describe('uniqueStoreName', () => {
  it('keeps the name if it is free', () => {
    expect(uniqueStoreName('Lidl', [store('a', 'Aldi')])).toBe('Lidl')
  })

  it('numbers it if it clashes, ignoring case', () => {
    const stores = [store('a', 'Lidl'), store('b', 'lidl 2')]
    expect(uniqueStoreName('Lidl', stores)).toBe('Lidl 3')
  })
})
