/**
 * Varias tiendas por hogar: cuál es la activa y qué se puede hacer con ellas.
 * Funciones puras; el id de la tienda activa vive en `state/activeStore.ts`.
 */
import type { Store } from './types'

/** Tienda que se crea sola la primera vez (los hogares de la F1 ya la tienen). */
export const DEFAULT_STORE_ID = 'principal'

/**
 * Tope de tiendas por hogar. Las reglas limitan `prices` y `rank` de cada producto a 10 entradas
 * (una por tienda), así que 8 deja margen para tiendas borradas con restos.
 */
export const MAX_STORES = 8

/** Orden estable para mostrar: por nombre, sin distinguir tildes ni mayúsculas. */
export function sortStores(stores: readonly Store[]): Store[] {
  return [...stores].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
}

/**
 * La tienda activa: la elegida en este dispositivo si sigue existiendo; si no, la habitual
 * (`principal`) y, si tampoco está, la primera por nombre. `null` si el hogar no tiene tiendas.
 */
export function pickActiveStore(
  stores: readonly Store[],
  preferredId: string | null,
): Store | null {
  if (stores.length === 0) return null
  return (
    stores.find((s) => s.id === preferredId) ??
    stores.find((s) => s.id === DEFAULT_STORE_ID) ??
    sortStores(stores)[0] ??
    null
  )
}

/** La única tienda del hogar no se puede borrar: el Modo Objetivo necesita un recorrido. */
export function canDeleteStore(stores: readonly Store[]): boolean {
  return stores.length > 1
}

export function canAddStore(stores: readonly Store[]): boolean {
  return stores.length < MAX_STORES
}

/**
 * Nombre para una tienda nueva que no choque con las existentes:
 * «Mi súper» → «Mi súper 2» → «Mi súper 3».
 */
export function uniqueStoreName(base: string, stores: readonly Store[]): string {
  const taken = new Set(stores.map((s) => s.name.trim().toLowerCase()))
  if (!taken.has(base.toLowerCase())) return base
  for (let n = 2; n < 100; n++) {
    const candidate = `${base} ${n}`
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
  return base
}

/** El nombre de una tienda, o «Tienda eliminada» si ya no existe (las compras se conservan). */
export function storeNameOf(stores: readonly Store[], storeId: string): string {
  return stores.find((s) => s.id === storeId)?.name ?? 'Tienda eliminada'
}
