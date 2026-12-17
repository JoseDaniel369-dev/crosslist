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

/** Total del carro: suma de las líneas en el carro que tienen precio. */
export function cartTotal(items: readonly Item[]): number {
  return items.reduce(
    (sum, it) =>
      it.status === 'cart' && it.priceCents != null ? sum + lineTotal(it.priceCents, it.qty) : sum,
    0,
  )
}
