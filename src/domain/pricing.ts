/**
 * Prices in (integer) cents so floating-point errors do not creep in.
 * Input in Spanish format ("1,15") and output with Intl es-ES in euros.
 */
import type { Item } from './types'

const MAX_CENTS = 9_999_99

const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const plain = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "1,15" · "1.15" · "1" · " 2,3 € " → cents. Returns null if it is not a valid price. */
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

/** 115 → "1,15" (to fill the price field). */
export function formatPriceInput(cents: number): string {
  return plain.format(cents / 100)
}

/** Line total: unit price × quantity (no quantity = 1). */
export function lineTotal(unitCents: number, qty: number | null): number {
  return Math.round(unitCents * (qty && qty > 0 ? qty : 1))
}

/**
 * Units that are really in the cart: all the requested ones, or the ones put in if there were fewer
 * («4 de 6»). Without a requested quantity it is one unit. 0 if the product is not in the cart.
 */
export function unitsInCart(item: Pick<Item, 'status' | 'qty' | 'qtyInCart'>): number {
  if (item.status !== 'cart') return 0
  const wanted = item.qty && item.qty > 0 ? item.qty : 1
  if (item.qtyInCart == null) return wanted
  return Math.min(Math.max(item.qtyInCart, 0), wanted)
}

/** Requested units that did not go into the cart (0 except for partial purchases). */
export function unitsMissing(item: Pick<Item, 'status' | 'qty' | 'qtyInCart'>): number {
  if (item.status !== 'cart') return 0
  return (item.qty && item.qty > 0 ? item.qty : 1) - unitsInCart(item)
}

/** Cart total: sum of the cart lines that have a price, proportional to what went in. */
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
  /** Difference in cents: positive if it goes up, negative if it goes down. */
  diffCents: number
  direction: 'up' | 'down'
}

/**
 * How a price changed since the last time it was noted. `null` if there is nothing to compare with or
 * if it is the same price.
 */
export function priceChange(
  lastCents: number | null | undefined,
  nowCents: number | null,
): PriceChange | null {
  if (lastCents == null || nowCents == null || lastCents === nowCents) return null
  const diffCents = nowCents - lastCents
  return { diffCents, direction: diffCents > 0 ? 'up' : 'down' }
}

/** «+0,10 €» / «−0,05 €» (with the typographic minus sign). */
export function formatPriceDiff(diffCents: number): string {
  const sign = diffCents > 0 ? '+' : '\u2212'
  return `${sign}${formatPrice(Math.abs(diffCents))}`
}

/** To read it aloud: «Sube 0,10 € desde la última vez». */
export function describePriceChange(change: PriceChange): string {
  const verb = change.direction === 'up' ? 'Sube' : 'Baja'
  return `${verb} ${formatPrice(Math.abs(change.diffCents))} desde la última vez`
}
