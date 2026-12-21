/**
 * Copia de seguridad del hogar en JSON: tiendas, memoria de productos, plantillas y compras.
 * La lista viva no se incluye (es efímera) ni las personas: los uid no sirven fuera del hogar.
 * `parseBackup` valida y recorta a los límites de las reglas para que importar nunca falle por eso.
 */
import { DEFAULT_SECTION_ORDER, sectionOrOther, type SectionId } from '../data/sections'
import { MAX_NAME } from './addItems'
import { MAX_STORES } from './stores'
import { MAX_TEMPLATES, MAX_TEMPLATE_NAME, sanitizeTemplateItems, type Template } from './templates'
import type { ProductMemory, ProductPrice, Store, Trip } from './types'

export const BACKUP_APP = 'crosslist'
export const BACKUP_VERSION = 1
/** Tope de compras que se importan (las reglas no limitan, pero un archivo ajeno no debe desbordar). */
export const MAX_BACKUP_TRIPS = 500
export const MAX_BACKUP_PRODUCTS = 2000
/** Un archivo de copia razonable pesa pocos cientos de KB. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export interface BackupTrip {
  id: string
  storeId: string
  startedAt: number
  endedAt: number
  sequence: { normName: string; at: number }[]
  missing: string[]
  totalCents: number
  budgetCents: number | null
  score: number | null
  backtracks: number | null
  forgotten: number | null
}

export interface Backup {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: number
  householdName: string
  stores: Store[]
  products: ProductMemory[]
  templates: Omit<Template, 'id'>[]
  trips: BackupTrip[]
}

export interface BackupSource {
  householdName: string
  stores: readonly Store[]
  products: Iterable<ProductMemory>
  templates: readonly Template[]
  trips: readonly Trip[]
}

export function buildBackup(source: BackupSource, now: number): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now,
    householdName: source.householdName,
    stores: source.stores.map((s) => ({
      id: s.id,
      name: s.name,
      sectionOrder: [...s.sectionOrder],
    })),
    products: [...source.products].map((p) => ({ ...p })),
    templates: source.templates.map((t) => ({ name: t.name, items: t.items })),
    trips: source.trips
      .filter((t): t is Trip & { endedAt: number } => t.endedAt !== null)
      .map((t) => ({
        id: t.id,
        storeId: t.storeId,
        startedAt: t.startedAt,
        endedAt: t.endedAt,
        sequence: t.sequence.map((s) => ({ normName: s.normName, at: s.at })),
        missing: [...t.missing],
        totalCents: t.totalCents,
        budgetCents: t.budgetCents,
        score: t.score,
        backtracks: t.backtracks,
        forgotten: t.forgotten,
      })),
  }
}

export function backupFileName(now: number): string {
  const d = new Date(now)
  const p = (n: number) => String(n).padStart(2, '0')
  return `crosslist-copia-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null
  const t = v.trim().slice(0, max).trim()
  return t || null
}

const int = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(Math.trunc(v), min), max) : null

const MAX_MS = 8.64e15

/** Los ids de documento no pueden llevar `/` ni ser `.`/`..`. */
const docId = (v: unknown): string | null => {
  const t = text(v, 64)
  return t && !t.includes('/') && t !== '.' && t !== '..' && !t.startsWith('__') ? t : null
}

function parseStore(raw: unknown): Store | null {
  if (!isRecord(raw)) return null
  const id = docId(raw.id)
  const name = text(raw.name, 40)
  if (!id || !name) return null
  const order: SectionId[] = Array.isArray(raw.sectionOrder)
    ? [...new Set<SectionId>(raw.sectionOrder.map((s: unknown) => sectionOrOther(s)))]
    : []
  // Las secciones que falten se añaden al final, como hace la app con tiendas antiguas.
  const sectionOrder: SectionId[] = [
    ...order,
    ...DEFAULT_SECTION_ORDER.filter((s) => !order.includes(s)),
  ]
  return { id, name, sectionOrder }
}

function parsePrices(raw: unknown): Record<string, ProductPrice> {
  const out: Record<string, ProductPrice> = {}
  if (!isRecord(raw)) return out
  for (const [storeId, v] of Object.entries(raw).slice(0, MAX_STORES)) {
    if (!isRecord(v) || !docId(storeId)) continue
    const last = int(v.lastCents, 0, 100_000_000)
    if (last === null) continue
    out[storeId] = {
      lastCents: last,
      prevCents: int(v.prevCents, 0, 100_000_000),
      at: int(v.at, 0, MAX_MS) ?? 0,
    }
  }
  return out
}

function parseRank(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!isRecord(raw)) return out
  for (const [storeId, v] of Object.entries(raw).slice(0, MAX_STORES)) {
    if (docId(storeId) && typeof v === 'number' && Number.isFinite(v)) {
      out[storeId] = Math.min(Math.max(v, 0), 1)
    }
  }
  return out
}

function parseProduct(raw: unknown): ProductMemory | null {
  if (!isRecord(raw)) return null
  const normName = docId(raw.normName)
  const displayName = text(raw.displayName, MAX_NAME)
  if (!normName || !displayName) return null
  return {
    normName,
    displayName,
    sectionId: sectionOrOther(raw.sectionId),
    timesBought: int(raw.timesBought, 0, 100_000) ?? 0,
    lastBoughtAt: int(raw.lastBoughtAt, 0, MAX_MS),
    prices: parsePrices(raw.prices),
    rank: parseRank(raw.rank),
  }
}

function parseTrip(raw: unknown): BackupTrip | null {
  if (!isRecord(raw)) return null
  const id = docId(raw.id)
  const storeId = docId(raw.storeId)
  const startedAt = int(raw.startedAt, 0, MAX_MS)
  const endedAt = int(raw.endedAt, 0, MAX_MS)
  const totalCents = int(raw.totalCents, 0, 100_000_000)
  if (!id || !storeId || startedAt === null || endedAt === null || totalCents === null) return null
  const sequence = Array.isArray(raw.sequence)
    ? raw.sequence
        .map((s) =>
          isRecord(s) && docId(s.normName) !== null
            ? { normName: docId(s.normName)!, at: int(s.at, 0, MAX_MS) ?? 0 }
            : null,
        )
        .filter((s): s is { normName: string; at: number } => s !== null)
        .slice(0, 500)
    : []
  const missing = Array.isArray(raw.missing)
    ? raw.missing
        .map(docId)
        .filter((m): m is string => m !== null)
        .slice(0, 500)
    : []
  return {
    id,
    storeId,
    startedAt,
    endedAt,
    sequence,
    missing,
    totalCents,
    budgetCents: int(raw.budgetCents, 0, 100_000_000),
    score: int(raw.score, 0, 100),
    backtracks: int(raw.backtracks, 0, 500),
    forgotten: int(raw.forgotten, 0, 500),
  }
}

function parseTemplate(raw: unknown): Omit<Template, 'id'> | null {
  if (!isRecord(raw)) return null
  const name = text(raw.name, MAX_TEMPLATE_NAME)
  const items = sanitizeTemplateItems(raw.items)
  return name && items.length > 0 ? { name, items } : null
}

function list<T>(raw: unknown, parse: (v: unknown) => T | null, max: number): T[] {
  return Array.isArray(raw)
    ? raw
        .map(parse)
        .filter((v): v is T => v !== null)
        .slice(0, max)
    : []
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; reason: string }

/** Lee un archivo de copia. Lo que no sea de CrossList o esté roto se rechaza con un motivo claro. */
export function parseBackup(raw: string): ParseResult {
  if (raw.length > MAX_BACKUP_BYTES) return { ok: false, reason: 'El archivo es demasiado grande.' }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'El archivo no es una copia de CrossList.' }
  }
  if (!isRecord(data) || data.app !== BACKUP_APP) {
    return { ok: false, reason: 'El archivo no es una copia de CrossList.' }
  }
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) {
    return { ok: false, reason: 'La copia es de una versión más nueva de la app.' }
  }
  const backup: Backup = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: int(data.exportedAt, 0, MAX_MS) ?? 0,
    householdName: text(data.householdName, 60) ?? 'Mi hogar',
    stores: list(data.stores, parseStore, MAX_STORES),
    products: list(data.products, parseProduct, MAX_BACKUP_PRODUCTS),
    templates: list(data.templates, parseTemplate, MAX_TEMPLATES),
    trips: list(data.trips, parseTrip, MAX_BACKUP_TRIPS),
  }
  const empty =
    backup.stores.length +
      backup.products.length +
      backup.templates.length +
      backup.trips.length ===
    0
  return empty ? { ok: false, reason: 'La copia no contiene datos.' } : { ok: true, backup }
}
