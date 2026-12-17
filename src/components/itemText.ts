import type { Item } from '../domain/types'

/** "Yogur griego × 4" */
export function itemLabel(item: Pick<Item, 'name' | 'qty'>): string {
  return item.qty && item.qty > 1 ? `${item.name} × ${item.qty}` : item.name
}

/** "× 2 · brik 1 L" (cantidad y unidad, sin la nota). */
export function itemAmount(item: Pick<Item, 'qty' | 'unit'>): string {
  return [item.qty && item.qty > 1 ? `× ${item.qty}` : null, item.unit].filter(Boolean).join(' · ')
}

/** Para leer en voz alta o anunciar: "leche entera, 2 unidades, brik 1 L". */
export function itemSpeech(item: Pick<Item, 'name' | 'qty' | 'unit'>): string {
  return [item.name, item.qty && item.qty > 1 ? `${item.qty} unidades` : null, item.unit]
    .filter(Boolean)
    .join(', ')
}
