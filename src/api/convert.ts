/**
 * Conversión entre documentos de Firestore y tipos del dominio. Es el único
 * sitio donde existe `Timestamp`: fuera de `src/api` todo son epoch ms.
 */
import {
  Timestamp,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { SECTIONS, type SectionId } from '../data/sections'
import type {
  Household,
  Invite,
  Item,
  ItemStatus,
  Member,
  ProductMemory,
  ProductPrice,
  Store,
  TripStep,
} from '../domain/types'

/**
 * Los tiempos de servidor aún sin confirmar (escrituras pendientes u offline)
 * llegan estimados con la hora del dispositivo en lugar de `null`.
 */
export const SNAPSHOT_OPTIONS = { serverTimestamps: 'estimate' } as const

const SECTION_IDS = new Set<string>(SECTIONS.map((s) => s.id))
const STATUSES = new Set<string>(['pending', 'cart', 'missing'])

export function millis(value: unknown): number | null {
  return value instanceof Timestamp ? value.toMillis() : null
}

export function sectionOrOther(value: unknown): SectionId {
  return typeof value === 'string' && SECTION_IDS.has(value) ? (value as SectionId) : 'otros'
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function nullableText(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function nullableNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}

type Snap = DocumentSnapshot | QueryDocumentSnapshot

function dataOf(snap: Snap): DocumentData {
  return snap.data(SNAPSHOT_OPTIONS) ?? {}
}

export function toHousehold(snap: Snap): Household {
  const d = dataOf(snap)
  return {
    id: snap.id,
    name: text(d.name, 'Mi hogar'),
    members: strings(d.members),
    createdAt: millis(d.createdAt) ?? 0,
  }
}

export function toMember(snap: Snap): Member {
  const d = dataOf(snap)
  return {
    uid: snap.id,
    displayName: text(d.displayName, 'Alguien'),
    color: text(d.color, '#475569'),
    joinedAt: millis(d.joinedAt) ?? 0,
  }
}

export function toInvite(snap: Snap): Invite {
  const d = dataOf(snap)
  return {
    code: snap.id,
    householdId: text(d.householdId),
    householdName: text(d.householdName, 'un hogar'),
    createdBy: text(d.createdBy),
    inviterName: text(d.inviterName, 'Alguien'),
    createdAt: millis(d.createdAt) ?? 0,
  }
}

export function toItem(snap: Snap): Item {
  const d = dataOf(snap)
  const status = text(d.status)
  return {
    id: snap.id,
    name: text(d.name),
    normName: text(d.normName),
    qty: nullableNumber(d.qty),
    unit: nullableText(d.unit),
    note: nullableText(d.note),
    sectionId: sectionOrOther(d.sectionId),
    status: STATUSES.has(status) ? (status as ItemStatus) : 'pending',
    priceCents: nullableNumber(d.priceCents),
    addedBy: text(d.addedBy),
    addedAt: millis(d.addedAt) ?? Date.now(),
    checkedAt: millis(d.checkedAt),
    checkedBy: nullableText(d.checkedBy),
  }
}

export function toStore(snap: Snap): Store {
  const d = dataOf(snap)
  return {
    id: snap.id,
    name: text(d.name, 'Mi súper'),
    sectionOrder: strings(d.sectionOrder).filter((s): s is SectionId => SECTION_IDS.has(s)),
  }
}

function toPrice(value: unknown): ProductPrice | null {
  if (typeof value !== 'object' || value === null) return null
  const p = value as Record<string, unknown>
  if (typeof p.lastCents !== 'number') return null
  return { lastCents: p.lastCents, prevCents: nullableNumber(p.prevCents), at: millis(p.at) ?? 0 }
}

export function toProduct(snap: Snap): ProductMemory {
  const d = dataOf(snap)
  const prices: Record<string, ProductPrice> = {}
  if (typeof d.prices === 'object' && d.prices !== null) {
    for (const [storeId, raw] of Object.entries(d.prices)) {
      const price = toPrice(raw)
      if (price) prices[storeId] = price
    }
  }
  const rank: Record<string, number> = {}
  if (typeof d.rank === 'object' && d.rank !== null) {
    for (const [storeId, value] of Object.entries(d.rank)) {
      if (typeof value === 'number') rank[storeId] = value
    }
  }
  return {
    normName: snap.id,
    displayName: text(d.displayName, snap.id),
    sectionId: sectionOrOther(d.sectionId),
    timesBought: nullableNumber(d.timesBought) ?? 0,
    lastBoughtAt: millis(d.lastBoughtAt),
    prices,
    rank,
  }
}

export function toTripStep(value: unknown): TripStep | null {
  if (typeof value !== 'object' || value === null) return null
  const s = value as Record<string, unknown>
  if (typeof s.normName !== 'string' || typeof s.at !== 'number' || typeof s.by !== 'string') {
    return null
  }
  return { normName: s.normName, at: s.at, by: s.by }
}
