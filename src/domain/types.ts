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
  /** Para decir «Ana te invita a Casa» a quien aún no puede leer el hogar. */
  householdName: string
  createdBy: string
  inviterName: string
  createdAt: number
}

/** Ficha de cada miembro del hogar: nombre y color con los que aparece en la lista. */
export interface Member {
  uid: string
  displayName: string
  color: string
  joinedAt: number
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
  /**
   * Cantidades parciales: cuántas unidades se metieron al carro cuando son menos que `qty` («4 de 6»).
   * `null` = todas las pedidas. Solo significa algo con `status: 'cart'`.
   */
  qtyInCart: number | null
  addedBy: string
  addedAt: number
  checkedAt: number | null
  checkedBy: string | null
}

/** Nuevo estado de un producto al tacharlo, saltarlo a «no hay» o reabrirlo. */
export interface ItemState {
  id: string
  status: ItemStatus
  priceCents: number | null
  /** Unidades metidas al carro si son menos que las pedidas; ausente o `null` = todas. */
  qtyInCart?: number | null
}

/** Producto que se va a añadir a la lista (siempre entra como pendiente). */
export interface NewItem {
  name: string
  normName: string
  qty: number | null
  unit: string | null
  note: string | null
  sectionId: SectionId
}

export interface Store {
  id: string
  name: string
  sectionOrder: SectionId[]
}

/** Último precio unitario de un producto en una tienda, y el anterior (para avisar de subidas en F2). */
export interface ProductPrice {
  lastCents: number
  prevCents: number | null
  at: number
}

/** Memoria del hogar sobre un producto: sección elegida, precios y posición aprendida por tienda. */
export interface ProductMemory {
  normName: string
  displayName: string
  sectionId: SectionId
  timesBought: number
  lastBoughtAt: number | null
  /** Por storeId. */
  prices: Record<string, ProductPrice>
  /** Posición normalizada (0..1) en el recorrido de cada tienda, por storeId. */
  rank: Record<string, number>
}

/** Un producto metido en el carro durante una compra. */
export interface TripStep {
  normName: string
  at: number
  by: string
}

/** Una compra terminada: sirve para aprender el recorrido de la tienda. */
export interface Trip {
  id: string
  storeId: string
  startedAt: number
  endedAt: number | null
  participants: string[]
  /** Productos en el orden en que se metieron en el carro. */
  sequence: TripStep[]
  /** normNames que no había. */
  missing: string[]
  totalCents: number
  /** Presupuesto que se puso a esta compra, si se puso. */
  budgetCents: number | null
  /** Puntuación 0–100; `null` si se hizo en modo zen o es anterior a la F2. */
  score: number | null
  /** Veces que se volvió a una sección ya dejada atrás. */
  backtracks: number | null
  /** Productos que se dejaron pendientes (ni al carro ni «no hay»). */
  forgotten: number | null
}
