/**
 * Target mode queue.
 * - Pending products go in route order.
 * - Skipped ones go to the end, in the order they were skipped.
 * - "Lo tengo delante": a focused product becomes the target without reordering the rest.
 */
import type { Item } from './types'

/** Pending products in route order with the skipped ones at the end. `routeItems` arrives already sorted. */
export function pendingQueue<T extends Pick<Item, 'id' | 'status'>>(
  routeItems: readonly T[],
  skipped: readonly string[],
): T[] {
  const pending = routeItems.filter((it) => it.status === 'pending')
  const skippedSet = new Set(skipped)
  const ahead = pending.filter((it) => !skippedSet.has(it.id))
  const byId = new Map(pending.map((it) => [it.id, it]))
  const behind = skipped.map((id) => byId.get(id)).filter((it): it is T => it !== undefined)
  return [...ahead, ...behind]
}

/** Current target: the focused one if it is still pending; otherwise, the first in the queue. */
export function currentTarget<T extends Pick<Item, 'id'>>(
  queue: readonly T[],
  focusId: string | null,
): T | null {
  if (focusId) {
    const focused = queue.find((it) => it.id === focusId)
    if (focused) return focused
  }
  return queue[0] ?? null
}

/** The `n` products after the current target. */
export function upcoming<T extends Pick<Item, 'id'>>(
  queue: readonly T[],
  current: T | null,
  n: number,
): T[] {
  return queue.filter((it) => it.id !== current?.id).slice(0, n)
}

/** Record a skip: the product goes to the end (if it was already skipped, it goes back to the end). */
export function skip(skipped: readonly string[], id: string): string[] {
  return [...skipped.filter((x) => x !== id), id]
}
