/**
 * Precios en céntimos (enteros) para no arrastrar errores de coma flotante.
 * Entrada en formato español ("1,15") y salida con Intl es-ES en euros.
 */
import type { Item } from './types'

const MAX_CENTS = 9_999_99

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const plain = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "1,15" · "1.15" · "1" · " 2,3 € " → céntimos. Devuelve null si no es un precio válido. */
export function parsePrice(input: string): number | null {
  const cleaned = input.replace(/\s|€/g, '').replace(',', '.')
  if (!/^\d{1,6}(\.\d{0,2})?$/.test(cleaned)) return null
  const cents = Math.round(Number(cleaned) * 100)
  if (!Number.isFinite(cents) || cents > MAX_CENTS) return null
  return cents
}

/** 115 → "1,15 €" */
export function formatPrice(cents: number): string {
  return euro.format(cents / 100)
}

/** 115 → "1,15" (para rellenar el campo de precio). */
export function formatPriceInput(cents: number): string {
  return plain.format(cents / 100)
}

/** Total de una línea: precio unitario × cantidad (sin cantidad = 1). */
export function lineTotal(unitCents: number, qty: number | null): number {
  return Math.round(unitCents * (qty && qty > 0 ? qty : 1))
}

/**
 * Unidades que de verdad están en el carro: todas las pedidas, o las que se metieron si eran menos
 * («4 de 6»). Sin cantidad pedida es una unidad. 0 si el producto no está en el carro.
 */
export function unitsInCart(item: Pick<Item, 'status' | 'qty' | 'qtyInCart'>): number {
  if (item.status !== 'cart') return 0
  const wanted = item.qty && item.qty > 0 ? item.qty : 1
  if (item.qtyInCart == null) return wanted
  return Math.min(Math.max(item.qtyInCart, 0), wanted)
}

/** Unidades pedidas que no entraron al carro (0 salvo en las compras parciales). */
export function unitsMissing(item: Pick<Item, 'status' | 'qty' | 'qtyInCart'>): number {
  if (item.status !== 'cart') return 0
  return (item.qty && item.qty > 0 ? item.qty : 1) - unitsInCart(item)
}

/** Total del carro: suma de las líneas en el carro que tienen precio, proporcional a lo metido. */
export function cartTotal(items: readonly Item[]): number {
  return items.reduce(
    (sum, it) =>
      it.status === 'cart' && it.priceCents != null
        ? sum + lineTotal(it.priceCents, unitsInCart(it))
        : sum,
    0,
  )
}

export interface PriceChange {
  /** Diferencia en céntimos: positiva si sube, negativa si baja. */
  diffCents: number
  direction: 'up' | 'down'
}

/**
 * Cómo ha cambiado un precio desde la última vez que se apuntó. `null` si no hay con qué comparar o
 * si es el mismo precio.
 */
export function priceChange(
  lastCents: number | null | undefined,
  nowCents: number | null,
): PriceChange | null {
  if (lastCents == null || nowCents == null || lastCents === nowCents) return null
  const diffCents = nowCents - lastCents
  return { diffCents, direction: diffCents > 0 ? 'up' : 'down' }
}

/** «+0,10 €» / «−0,05 €» (con el signo menos tipográfico). */
export function formatPriceDiff(diffCents: number): string {
  const sign = diffCents > 0 ? '+' : '\u2212'
  return `${sign}${formatPrice(Math.abs(diffCents))}`
}

/** Para leerlo en voz alta: «Sube 0,10 € desde la última vez». */
export function describePriceChange(change: PriceChange): string {
  const verb = change.direction === 'up' ? 'Sube' : 'Baja'
  return `${verb} ${formatPrice(Math.abs(change.diffCents))} desde la última vez`
}
