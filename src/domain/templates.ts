/**
 * List templates («Barbacoa», «Desayuno semanal»): sets of products added in
 * one go. They are saved in `templates/{id}` with the rules limits.
 */
import { MAX_NAME, MAX_QTY, MAX_UNIT } from './addItems'
import { normalizeName } from './normalize'
import type { ParsedItem } from './parseList'
import type { Item } from './types'

export const MAX_TEMPLATE_NAME = 40
export const MAX_TEMPLATE_ITEMS = 100
/** Cap on templates per household (the UI enforces it; the rules cannot count). */
export const MAX_TEMPLATES = 30

export interface TemplateItem {
  name: string
  qty: number | null
  unit: string | null
}

export interface Template {
  id: string
  name: string
  items: TemplateItem[]
}

function toTemplateItem(raw: unknown): TemplateItem | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.name !== 'string') return null
  const name = r.name.trim().slice(0, MAX_NAME).trim()
  if (!normalizeName(name)) return null
  const qty =
    typeof r.qty === 'number' && Number.isFinite(r.qty)
      ? Math.min(Math.max(Math.trunc(r.qty), 1), MAX_QTY)
      : null
  const unit = typeof r.unit === 'string' && r.unit.trim() ? r.unit.trim().slice(0, MAX_UNIT) : null
  return { name, qty, unit }
}

/** Cleans whatever comes from Firestore or a backup: drops what is not a product. */
export function sanitizeTemplateItems(raw: unknown): TemplateItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(toTemplateItem)
    .filter((it): it is TemplateItem => it !== null)
    .slice(0, MAX_TEMPLATE_ITEMS)
}

/** Template from what is pending on the list (one product per name, adding up quantities). */
export function itemsToTemplate(items: readonly Item[]): TemplateItem[] {
  const byName = new Map<string, TemplateItem>()
  for (const it of items) {
    if (it.status !== 'pending') continue
    const normName = it.normName || normalizeName(it.name)
    const existing = byName.get(normName)
    if (existing) {
      existing.qty = Math.min((existing.qty ?? 1) + (it.qty ?? 1), MAX_QTY)
    } else {
      byName.set(normName, { name: it.name, qty: it.qty, unit: it.unit })
    }
  }
  return [...byName.values()].slice(0, MAX_TEMPLATE_ITEMS)
}

/** What is added to the list when using the template (goes through `planAdd`, which merges repeats). */
export function templateToParsed(template: Pick<Template, 'items'>): ParsedItem[] {
  return template.items.map((it) => ({ name: it.name, qty: it.qty, unit: it.unit }))
}

/** Valid name for a template, or `null` if it ends up empty. */
export function cleanTemplateName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_TEMPLATE_NAME).trim()
  return name || null
}
