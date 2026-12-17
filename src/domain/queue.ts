/**
 * Cola del Modo Objetivo.
 * - Los pendientes van en orden de recorrido.
 * - Los saltados se van al final, en el orden en que se saltaron.
 * - "Lo tengo delante": un producto enfocado pasa a ser el objetivo sin reordenar el resto.
 */
import type { Item } from './types'

/** Pendientes en orden de recorrido con los saltados al final. `routeItems` ya viene ordenado. */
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

/** Objetivo actual: el enfocado si sigue pendiente; si no, el primero de la cola. */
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

/** Los `n` siguientes al objetivo actual. */
export function upcoming<T extends Pick<Item, 'id'>>(
  queue: readonly T[],
  current: T | null,
  n: number,
): T[] {
  return queue.filter((it) => it.id !== current?.id).slice(0, n)
}

/** Registrar un salto: el producto se va al final (si ya estaba saltado, vuelve al final). */
export function skip(skipped: readonly string[], id: string): string[] {
  return [...skipped.filter((x) => x !== id), id]
}
