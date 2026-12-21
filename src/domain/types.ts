/**
 * Domain types. No Firebase dependencies: dates are epoch ms
 * and the `src/api` layer converts from and to Firestore.
 */
import type { SectionId } from '../data/sections'

export type { SectionId }

/** pending = to pick up · cart = in the cart (crossed off) · missing = "no hay" at the store */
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
  /** To say «Ana te invita a Casa» to someone who cannot read the household yet. */
  householdName: string
  createdBy: string
  inviterName: string
  createdAt: number
}

/** Profile of each household member: name and color they appear with on the list. */
export interface Member {
  uid: string
  displayName: string
  color: string
  joinedAt: number
}

/** A product on the household's live list. */
export interface Item {
  id: string
  name: string
  /** Normalized name (lower case, no accents, singular) to group and learn. */
  normName: string
  qty: number | null
  unit: string | null
  note: string | null
  sectionId: SectionId
  status: ItemStatus
  /** Unit price in cents noted when it went into the cart (line total = price × quantity). */
  priceCents: number | null
  /**
   * Partial quantities: how many units went into the cart when fewer than `qty` («4 de 6»).
   * `null` = all the requested ones. Only meaningful with `status: 'cart'`.
   */
  qtyInCart: number | null
  addedBy: string
  addedAt: number
  checkedAt: number | null
  checkedBy: string | null
}

/** New status of a product when crossing it off, marking it «no hay» or reopening it. */
export interface ItemState {
  id: string
  status: ItemStatus
  priceCents: number | null
  /** Units put into the cart if fewer than requested; missing or `null` = all of them. */
  qtyInCart?: number | null
}

/** Product about to be added to the list (it always goes in as pending). */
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

/** Last unit price of a product at a store, and the previous one (for rise alerts). */
export interface ProductPrice {
  lastCents: number
  prevCents: number | null
  at: number
}

/** Household memory about a product: chosen section, prices and learned position per store. */
export interface ProductMemory {
  normName: string
  displayName: string
  sectionId: SectionId
  timesBought: number
  lastBoughtAt: number | null
  /** By storeId. */
  prices: Record<string, ProductPrice>
  /** Normalized position (0..1) on each store's route, by storeId. */
  rank: Record<string, number>
}

/** A product put into the cart during a trip. */
export interface TripStep {
  normName: string
  at: number
  by: string
}

/** A finished trip: used to learn the store's route. */
export interface Trip {
  id: string
  storeId: string
  startedAt: number
  endedAt: number | null
  participants: string[]
  /** Products in the order they went into the cart. */
  sequence: TripStep[]
  /** normNames that were not available. */
  missing: string[]
  totalCents: number
  /** Budget set for this trip, if any. */
  budgetCents: number | null
  /** Score 0–100; `null` if done in zen mode or older than F2. */
  score: number | null
  /** Times the route went back to a section already left behind. */
  backtracks: number | null
  /** Products left pending (neither in the cart nor «no hay»). */
  forgotten: number | null
}
