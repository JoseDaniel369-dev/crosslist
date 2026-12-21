/**
 * Target mode shopping session.
 *
 * There are two instances of the same store:
 * - `useShopSession`: the real trip. Products come from the household (Firestore)
 *   and actions are written through a gateway (`ShopGateway`) that
 *   `state/sync.ts` sets up. Nothing waits for the network: the local Firestore cache
 *   returns the change instantly, offline too.
 * - `useDemoSession`: the onboarding sample list, which lives in memory.
 *
 * The store also keeps what belongs only to this device: the skipped ones, the
 * focused target and the undo stack.
 */
import { create } from 'zustand'
import { createDemoItems, createDemoPrices } from '../data/demoList'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { skip as skipInQueue } from '../domain/queue'
import type { Item, ItemState, SectionId } from '../domain/types'

/** How shopping actions are written when a household is connected. */
export interface ShopGateway {
  setStates: (states: readonly ItemState[]) => void
  /** Closes the trip: saves the summary, removes what was bought and returns what was not available. */
  finish: (items: readonly Item[]) => void
}

type UndoEntry = {
  label: string
  /** Previous state of the products the action changed. */
  before: ItemState[]
  skipped: string[]
  focusId: string | null
  prices: Record<string, number>
}

export interface ShopSession {
  /** `false` until the products arrive (from the cache or the server). */
  ready: boolean
  storeName: string
  sectionOrder: readonly SectionId[]
  items: Item[]
  /** Last known unit price by normalized name (at the active store). */
  prices: Record<string, number>
  /** Learned position (0..1) of each product on the active store's route. */
  ranks: Record<string, number>
  /** Sections that are mine in a trip split; empty = all of them. */
  assigned: readonly SectionId[]
  /** My uid (to know which products someone else added). */
  uid: string | null
  /** Products another member added during the trip: id → who (until they are resolved). */
  fresh: Record<string, string>
  skipped: string[]
  focusId: string | null
  undoStack: UndoEntry[]
  gateway: ShopGateway | null

  /** `units` = how many go in if fewer than requested («4 de 6»); without it, all of them. */
  putInCart: (id: string, priceCents: number | null, units?: number) => void
  skip: (id: string) => void
  markMissing: (id: string) => void
  /** Returns to pending a product that was in the cart or out of stock. */
  reopen: (id: string) => void
  focus: (id: string | null) => void
  undo: () => string | null
  /** Finishes the trip and clears what belonged only to this device. */
  finish: () => void

  // Used by `state/sync.ts` and the sample list to feed the store.
  connect: (gateway: ShopGateway | null) => void
  setItems: (items: Item[]) => void
  setConfig: (config: {
    storeName?: string
    sectionOrder?: readonly SectionId[]
    prices?: Record<string, number>
    ranks?: Record<string, number>
    assigned?: readonly SectionId[]
    uid?: string | null
  }) => void
}

const UNDO_LIMIT = 30
const DEMO_USER = 'yo'

function withoutKey(record: Record<string, string>, key: string): Record<string, string> {
  if (!(key in record)) return record
  const { [key]: _removed, ...rest } = record
  void _removed
  return rest
}

function snapshotBefore(items: readonly Item[], id: string): ItemState[] {
  const item = items.find((it) => it.id === id)
  return item
    ? [{ id, status: item.status, priceCents: item.priceCents, qtyInCart: item.qtyInCart }]
    : []
}

/** Applies statuses to the local list (sample list only). */
function applyLocal(items: Item[], states: readonly ItemState[]): Item[] {
  const byId = new Map(states.map((s) => [s.id, s]))
  const now = Date.now()
  return items.map((it) => {
    const state = byId.get(it.id)
    if (!state) return it
    const resolved = state.status !== 'pending'
    return {
      ...it,
      status: state.status,
      priceCents: state.priceCents,
      qtyInCart: state.status === 'cart' ? (state.qtyInCart ?? null) : null,
      checkedAt: resolved ? now : null,
      checkedBy: resolved ? DEMO_USER : null,
    }
  })
}

interface ShopStoreOptions {
  storeName: string
  items: () => Item[]
  prices: () => Record<string, number>
  ready: boolean
  /** The sample list remembers prices instantly; the real one saves them when finishing. */
  rememberPricesLocally: boolean
}

function createShopStore(options: ShopStoreOptions) {
  return create<ShopSession>()((set, get) => {
    function applyStates(states: readonly ItemState[]) {
      const { gateway } = get()
      if (gateway) gateway.setStates(states)
      else set((s) => ({ items: applyLocal(s.items, states) }))
    }

    function record(label: string, before: ItemState[]): UndoEntry[] {
      const s = get()
      const entry: UndoEntry = {
        label,
        before,
        skipped: s.skipped,
        focusId: s.focusId,
        prices: s.prices,
      }
      return [...s.undoStack, entry].slice(-UNDO_LIMIT)
    }

    return {
      ready: options.ready,
      storeName: options.storeName,
      sectionOrder: DEFAULT_SECTION_ORDER,
      items: options.items(),
      prices: options.prices(),
      ranks: {},
      assigned: [],
      uid: null,
      fresh: {},
      skipped: [],
      focusId: null,
      undoStack: [],
      gateway: null,

      putInCart: (id, priceCents, units) => {
        const s = get()
        const item = s.items.find((it) => it.id === id)
        if (!item || item.status !== 'pending') return
        // It is only partial if at least one and fewer than requested go in.
        const wanted = item.qty ?? 1
        const qtyInCart = units !== undefined && units >= 1 && units < wanted ? units : null
        set({
          fresh: withoutKey(s.fresh, id),
          undoStack: record(item.name, snapshotBefore(s.items, id)),
          prices:
            options.rememberPricesLocally && priceCents != null
              ? { ...s.prices, [item.normName]: priceCents }
              : s.prices,
          skipped: s.skipped.filter((x) => x !== id),
          focusId: null,
        })
        applyStates([{ id, status: 'cart', priceCents, qtyInCart }])
      },

      skip: (id) => {
        const s = get()
        const item = s.items.find((it) => it.id === id)
        if (!item) return
        set({
          fresh: withoutKey(s.fresh, id),
          undoStack: record(item.name, []),
          skipped: skipInQueue(s.skipped, id),
          focusId: null,
        })
      },

      markMissing: (id) => {
        const s = get()
        const item = s.items.find((it) => it.id === id)
        if (!item || item.status !== 'pending') return
        set({
          fresh: withoutKey(s.fresh, id),
          undoStack: record(item.name, snapshotBefore(s.items, id)),
          skipped: s.skipped.filter((x) => x !== id),
          focusId: null,
        })
        applyStates([{ id, status: 'missing', priceCents: null, qtyInCart: null }])
      },

      reopen: (id) => {
        const s = get()
        const item = s.items.find((it) => it.id === id)
        if (!item || item.status === 'pending') return
        set({ undoStack: record(item.name, snapshotBefore(s.items, id)) })
        applyStates([{ id, status: 'pending', priceCents: null, qtyInCart: null }])
      },

      focus: (id) => set({ focusId: id }),

      undo: () => {
        const s = get()
        const last = s.undoStack.at(-1)
        if (!last) return null
        set({
          skipped: last.skipped,
          focusId: last.focusId,
          prices: last.prices,
          undoStack: s.undoStack.slice(0, -1),
        })
        if (last.before.length > 0) applyStates(last.before)
        return last.label
      },

      finish: () => {
        const { gateway, items } = get()
        if (gateway) gateway.finish(items)
        set({
          skipped: [],
          focusId: null,
          fresh: {},
          undoStack: [],
          ...(!gateway && { items: createDemoItems() }),
        })
      },

      connect: (gateway) => set({ gateway }),

      setItems: (items) =>
        set((s) => {
          const ids = new Set(items.map((it) => it.id))
          // Live requests: what another member adds while I shop is highlighted in my queue.
          const known = new Set(s.items.map((it) => it.id))
          const fresh: Record<string, string> = {}
          for (const [id, by] of Object.entries(s.fresh)) {
            const item = items.find((it) => it.id === id)
            if (item && item.status === 'pending') fresh[id] = by
          }
          if (s.ready && s.uid) {
            for (const it of items) {
              if (!known.has(it.id) && it.addedBy !== s.uid && it.status === 'pending') {
                fresh[it.id] = it.addedBy
              }
            }
          }
          const skipped = s.skipped.filter((id) => ids.has(id))
          return {
            ready: true,
            fresh,
            items,
            skipped: skipped.length === s.skipped.length ? s.skipped : skipped,
            focusId: s.focusId && ids.has(s.focusId) ? s.focusId : null,
          }
        }),

      setConfig: (config) => set(config),
    }
  })
}

/** The real trip: starts empty until `sync` connects the household. */
export const useShopSession = createShopStore({
  storeName: 'Mi súper',
  items: () => [],
  prices: () => ({}),
  ready: false,
  rememberPricesLocally: false,
})

/** Onboarding sample list: made-up data, in memory only. */
export const useDemoSession = createShopStore({
  storeName: 'Lista de ejemplo',
  items: createDemoItems,
  prices: createDemoPrices,
  ready: true,
  rememberPricesLocally: true,
})

export type ShopSessionHook = typeof useShopSession
