/**
 * Resumen de una compra al terminar: qué entró al carro y en qué orden, qué no
 * había, quién participó y cuánto costó. Con esto se guarda la compra y se
 * actualiza la memoria del hogar (F2 lo usará también para aprender el recorrido).
 */
import { cartTotal, unitsInCart, unitsMissing } from './pricing'
import type { Item, TripStep } from './types'

export interface TripSummary {
  startedAt: number
  endedAt: number
  participants: string[]
  /** Lo que entró al carro, en el orden en que se tachó. */
  sequence: TripStep[]
  /** normNames de lo que no había. */
  missing: string[]
  totalCents: number
  /** Productos que entraron al carro (salen de la lista). */
  purchased: Item[]
  /** Productos que no había (vuelven a pendientes para la próxima compra). */
  notFound: Item[]
  /** Compras parciales: de lo pedido entró menos y lo que falta vuelve a la lista. */
  partial: { item: Item; bought: number; remaining: number }[]
}

export function summarizeTrip(items: readonly Item[], now: number): TripSummary {
  const purchased = items
    .filter((it) => it.status === 'cart')
    .sort((a, b) => (a.checkedAt ?? 0) - (b.checkedAt ?? 0))
  const notFound = items.filter((it) => it.status === 'missing')
  const resolved = [...purchased, ...notFound]

  const times = resolved.map((it) => it.checkedAt).filter((t): t is number => t !== null)
  const participants = [...new Set(resolved.map((it) => it.checkedBy).filter(Boolean))] as string[]

  return {
    startedAt: times.length ? Math.min(...times) : now,
    endedAt: now,
    participants,
    sequence: purchased.map((it) => ({
      normName: it.normName,
      at: it.checkedAt ?? now,
      by: it.checkedBy ?? '',
    })),
    missing: notFound.map((it) => it.normName),
    totalCents: cartTotal(items),
    purchased,
    notFound,
    partial: purchased
      .filter((it) => unitsMissing(it) > 0)
      .map((item) => ({ item, bought: unitsInCart(item), remaining: unitsMissing(item) })),
  }
}

/**
 * Id de la compra a partir de los productos que cierra. Dos miembros que terminan la misma compra a
 * la vez calculan el mismo id: el segundo lote choca con una compra ya guardada (las compras no se
 * reescriben) y cae entero, así que `timesBought` no se cuenta dos veces. Los ids de producto son
 * únicos y salen de la lista al comprarse, de modo que una compra distinta nunca repite id.
 */
export function tripIdFor(items: readonly Pick<Item, 'id'>[]): string {
  const key = items
    .map((it) => it.id)
    .sort()
    .join(',')
  // cyrb53: hash de 53 bits sin dependencias; basta para distinguir compras de un mismo hogar.
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  const n = 4294967296 * (2097151 & h2) + (h1 >>> 0)
  return 'c' + n.toString(36)
}
