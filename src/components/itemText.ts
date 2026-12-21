import { unitsInCart, unitsMissing } from '../domain/pricing'
import type { Item } from '../domain/types'

/** "Yogur griego × 4" */
export function itemLabel(item: Pick<Item, 'name' | 'qty'>): string {
  return item.qty && item.qty > 1 ? `${item.name} × ${item.qty}` : item.name
}

/** "× 2 · brik 1 L" (quantity and unit, without the note). */
export function itemAmount(item: Pick<Item, 'qty' | 'unit'>): string {
  return [item.qty && item.qty > 1 ? `× ${item.qty}` : null, item.unit].filter(Boolean).join(' · ')
}

/** «4 de 6 en el carro» if the purchase was partial; `null` if everything requested went in. */
export function itemPartialNote(item: Pick<Item, 'status' | 'qty' | 'qtyInCart'>): string | null {
  const missing = unitsMissing(item)
  if (missing === 0) return null
  return `${unitsInCart(item)} de ${item.qty ?? 1} en el carro`
}

/** To read aloud or announce: "leche entera, 2 unidades, brik 1 L". */
export function itemSpeech(item: Pick<Item, 'name' | 'qty' | 'unit'>): string {
  return [item.name, item.qty && item.qty > 1 ? `${item.qty} unidades` : null, item.unit]
    .filter(Boolean)
    .join(', ')
}
