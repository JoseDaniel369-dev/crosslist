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
  it('sin tiendas no hay activa', () => {
    expect(pickActiveStore([], 'x')).toBeNull()
  })

  it('respeta la elegida si existe', () => {
    const stores = [store('principal'), store('lidl', 'Lidl')]
    expect(pickActiveStore(stores, 'lidl')?.id).toBe('lidl')
  })

  it('si la elegida ya no existe, vuelve a la habitual', () => {
    const stores = [store('lidl', 'Lidl'), store(DEFAULT_STORE_ID, 'Mi súper')]
    expect(pickActiveStore(stores, 'borrada')?.id).toBe(DEFAULT_STORE_ID)
  })

  it('sin la habitual, la primera por nombre', () => {
    const stores = [store('b', 'Mercadona'), store('a', 'Aldi')]
    expect(pickActiveStore(stores, null)?.id).toBe('a')
  })
})

describe('sortStores', () => {
  it('ordena sin distinguir tildes ni mayúsculas y no toca el original', () => {
    const stores = [store('1', 'lidl'), store('2', 'Ahorramás'), store('3', 'Carrefour')]
    expect(sortStores(stores).map((s) => s.name)).toEqual(['Ahorramás', 'Carrefour', 'lidl'])
    expect(stores[0]!.name).toBe('lidl')
  })
})

describe('límites', () => {
  it('no se borra la única tienda', () => {
    expect(canDeleteStore([store('a')])).toBe(false)
    expect(canDeleteStore([store('a'), store('b')])).toBe(true)
  })

  it('hay un tope de tiendas', () => {
    const many = Array.from({ length: MAX_STORES }, (_, i) => store(String(i)))
    expect(canAddStore(many.slice(0, -1))).toBe(true)
    expect(canAddStore(many)).toBe(false)
  })
})

describe('uniqueStoreName', () => {
  it('deja el nombre si está libre', () => {
    expect(uniqueStoreName('Lidl', [store('a', 'Aldi')])).toBe('Lidl')
  })

  it('numera si choca, sin distinguir mayúsculas', () => {
    const stores = [store('a', 'Lidl'), store('b', 'lidl 2')]
    expect(uniqueStoreName('Lidl', stores)).toBe('Lidl 3')
  })
})
