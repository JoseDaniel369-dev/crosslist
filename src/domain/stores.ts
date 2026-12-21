/**
 * Several stores per household: which one is active and what can be done with them.
 * Pure functions; the active store id lives in `state/activeStore.ts`.
 */
import type { Store } from './types'

/** Store created automatically the first time (F1 households already have it). */
export const DEFAULT_STORE_ID = 'principal'

/**
 * Cap on stores per household. The rules limit each product's `prices` and `rank` to 10 entries
 * (one per store), so 8 leaves room for deleted stores with leftovers.
 */
export const MAX_STORES = 8

/** Stable display order: by name, ignoring accents and case. */
export function sortStores(stores: readonly Store[]): Store[] {
  return [...stores].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
}

/**
 * The active store: the one chosen on this device if it still exists; otherwise the usual one
 * (`principal`) and, if that is missing too, the first by name. `null` if the household has no stores.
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

/** The household's only store cannot be deleted: target mode needs a route. */
export function canDeleteStore(stores: readonly Store[]): boolean {
  return stores.length > 1
}

export function canAddStore(stores: readonly Store[]): boolean {
  return stores.length < MAX_STORES
}

/**
 * Name for a new store that does not clash with the existing ones:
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

/** A store's name, or «Tienda eliminada» if it no longer exists (trips are kept). */
export function storeNameOf(stores: readonly Store[], storeId: string): string {
  return stores.find((s) => s.id === storeId)?.name ?? 'Tienda eliminada'
}
