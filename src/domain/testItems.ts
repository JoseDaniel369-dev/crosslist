/** Fábrica de productos para tests del dominio. */
import type { Item } from './types'

export function makeItem(partial: Partial<Item> & Pick<Item, 'id'>): Item {
  return {
    name: partial.id,
    normName: partial.id,
    qty: null,
    unit: null,
    note: null,
    sectionId: 'otros',
    status: 'pending',
    priceCents: null,
    qtyInCart: null,
    addedBy: 'test',
    addedAt: 0,
    checkedAt: null,
    checkedBy: null,
    ...partial,
  }
}
