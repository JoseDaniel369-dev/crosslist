/**
 * Plan to add products to the list (by hand or pasted): sorts each
 * one, and if an identical one was already pending, adds up the quantity instead of
 * duplicarlo.
 */
import type { SectionId } from '../data/sections'
import { categorize } from './categorize'
import { normalizeName } from './normalize'
import type { ParsedItem } from './parseList'
import type { Item, NewItem } from './types'

export const MAX_QTY = 99
/** Firestore rules limits: a product that exceeds them would make the whole batch fail. */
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
  /** Pending products that were already there: their quantity is increased. */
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
