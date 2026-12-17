/**
 * Tipos del dominio. Sin dependencias de Firebase: las fechas son epoch ms
 * y la capa `src/api` se encarga de convertir desde/hacia Firestore.
 */
import type { SectionId } from '../data/sections'

export type { SectionId }

/** pending = por coger · cart = en el carro (tachado) · missing = "no hay" en la tienda */
export type ItemStatus = 'pending' | 'cart' | 'missing'

export interface Household {
  id: string
  name: string
  members: string[]
  createdAt: number
}

export interface Invite {
  code: string
  householdId: string
  createdBy: string
  createdAt: number
}

/** Un producto de la lista viva del hogar. */
export interface Item {
  id: string
  name: string
  /** Nombre normalizado (minúsculas, sin tildes, singular) para agrupar y aprender. */
  normName: string
  qty: number | null
  unit: string | null
  note: string | null
  sectionId: SectionId
  status: ItemStatus
  /** Precio unitario en céntimos apuntado al meterlo en el carro (el total de línea = precio × cantidad). */
  priceCents: number | null
  addedBy: string
  addedAt: number
  checkedAt: number | null
  checkedBy: string | null
}

export interface Store {
  id: string
  name: string
  sectionOrder: SectionId[]
}

/** Memoria del hogar sobre un producto: sección elegida y posición aprendida por tienda. */
export interface ProductMemory {
  normName: string
  displayName: string
  sectionId: SectionId
  timesBought: number
  lastBoughtAt: number | null
  /** Posición normalizada (0..1) en el recorrido de cada tienda, por storeId. */
  rank: Record<string, number>
}

/** Una compra terminada: sirve para aprender el recorrido de la tienda. */
export interface Trip {
  id: string
  storeId: string
  startedAt: number
  endedAt: number | null
  /** normNames en el orden en que se metieron en el carro. */
  sequence: string[]
  missing: string[]
}
