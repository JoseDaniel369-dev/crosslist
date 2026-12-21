/**
 * Plantillas de lista («Barbacoa», «Desayuno semanal»): conjuntos de productos que se añaden de
 * golpe. Se guardan en `templates/{id}` con los límites de las reglas.
 */
import { MAX_NAME, MAX_QTY, MAX_UNIT } from './addItems'
import { normalizeName } from './normalize'
import type { ParsedItem } from './parseList'
import type { Item } from './types'

export const MAX_TEMPLATE_NAME = 40
export const MAX_TEMPLATE_ITEMS = 100
/** Tope de plantillas por hogar (la interfaz lo aplica; las reglas no pueden contar). */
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

/** Limpia lo que venga de Firestore o de una copia de seguridad: descarta lo que no sea un producto. */
export function sanitizeTemplateItems(raw: unknown): TemplateItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(toTemplateItem)
    .filter((it): it is TemplateItem => it !== null)
    .slice(0, MAX_TEMPLATE_ITEMS)
}

/** Plantilla a partir de lo pendiente en la lista (un producto por nombre, sumando cantidades). */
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

/** Lo que se añade a la lista al usar la plantilla (pasa por `planAdd`, que junta repetidos). */
export function templateToParsed(template: Pick<Template, 'items'>): ParsedItem[] {
  return template.items.map((it) => ({ name: it.name, qty: it.qty, unit: it.unit }))
}

/** Nombre válido para una plantilla, o `null` si queda vacío. */
export function cleanTemplateName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_TEMPLATE_NAME).trim()
  return name || null
}
