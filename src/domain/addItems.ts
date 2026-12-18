/**
 * Plan para añadir productos a la lista (a mano o pegados): clasifica cada
 * uno, y si ya había uno pendiente igual, suma la cantidad en lugar de
 * duplicarlo.
 */
import type { SectionId } from '../data/sections'
import { categorize } from './categorize'
import { normalizeName } from './normalize'
import type { ParsedItem } from './parseList'
import type { Item, NewItem } from './types'

export const MAX_QTY = 99
/** Límites de las reglas de Firestore: un producto que los pase haría fallar el lote entero. */
export const MAX_NAME = 120
export const MAX_UNIT = 40

function clampQty(qty: number | null): number | null {
  if (qty == null) return null
  const whole = Math.min(Math.max(Math.trunc(qty), 1), MAX_QTY)
  return Number.isFinite(whole) ? whole : null
}

export interface QtyMerge {
  id: string
  name: string
  qty: number
}

export interface AddPlan {
  creates: NewItem[]
  /** Productos pendientes que ya estaban: se les suma la cantidad. */
  merges: QtyMerge[]
}

export function planAdd(
  existing: readonly Item[],
  parsed: readonly ParsedItem[],
  memory?: ReadonlyMap<string, SectionId>,
): AddPlan {
  const creates: NewItem[] = []
  const merges = new Map<string, QtyMerge>()

  for (const p of parsed) {
    const name = p.name.trim().slice(0, MAX_NAME).trim()
    const normName = normalizeName(name).slice(0, MAX_NAME)
    if (!normName) continue
    const unit = p.unit ? p.unit.slice(0, MAX_UNIT) : null
    const qty = clampQty(p.qty)

    const duplicate = existing.find(
      (it) => it.status === 'pending' && it.normName === normName && (it.unit ?? null) === unit,
    )
    if (duplicate) {
      const base = merges.get(duplicate.id)?.qty ?? duplicate.qty ?? 1
      merges.set(duplicate.id, {
        id: duplicate.id,
        name: duplicate.name,
        qty: Math.min(base + (qty ?? 1), MAX_QTY),
      })
      continue
    }

    const sameBatch = creates.find((c) => c.normName === normName && c.unit === unit)
    if (sameBatch) {
      sameBatch.qty = Math.min((sameBatch.qty ?? 1) + (qty ?? 1), MAX_QTY)
      continue
    }

    creates.push({
      name,
      normName,
      qty,
      unit,
      note: null,
      sectionId: categorize(name, memory).sectionId,
    })
  }

  return { creates, merges: [...merges.values()] }
}
