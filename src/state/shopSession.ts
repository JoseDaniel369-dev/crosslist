/**
 * Sesión de compra del Modo Objetivo.
 *
 * Hay dos instancias del mismo almacén:
 * - `useShopSession`: la compra real. Los productos llegan del hogar (Firestore)
 *   y las acciones se escriben a través de una pasarela (`ShopGateway`) que
 *   monta `state/sync.ts`. Nada espera a la red: la caché local de Firestore
 *   devuelve el cambio al instante, también sin conexión.
 * - `useDemoSession`: la lista de ejemplo del onboarding, que vive en memoria.
 *
 * El almacén guarda además lo que es solo de este dispositivo: los saltados, el
 * objetivo enfocado y la pila de deshacer.
 */
import { create } from 'zustand'
import { createDemoItems, createDemoPrices } from '../data/demoList'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { skip as skipInQueue } from '../domain/queue'
import type { Item, ItemState, SectionId } from '../domain/types'

/** Cómo se escriben las acciones de la compra cuando hay un hogar conectado. */
export interface ShopGateway {
  setStates: (states: readonly ItemState[]) => void
  /** Cierra la compra: guarda el resumen, saca lo comprado y devuelve lo que no había. */
  finish: (items: readonly Item[]) => void
}

type UndoEntry = {
  label: string
  /** Estado anterior de los productos que cambió la acción. */
  before: ItemState[]
  skipped: string[]
  focusId: string | null
  prices: Record<string, number>
}

export interface ShopSession {
  /** `false` hasta que llegan los productos (de la caché o del servidor). */
  ready: boolean
  storeName: string
  sectionOrder: readonly SectionId[]
  items: Item[]
  /** Último precio unitario conocido por nombre normalizado (en la tienda activa). */
  prices: Record<string, number>
  /** Posición aprendida (0..1) de cada producto en el recorrido de la tienda activa. */
  ranks: Record<string, number>
  /** Secciones que me tocan en un reparto de la compra; vacío = todas. */
  assigned: readonly SectionId[]
  /** Mi uid (para saber qué productos añadió otro). */
  uid: string | null
  /** Productos que otro miembro ha añadido durante la compra: id → quién (hasta que se resuelven). */
  fresh: Record<string, string>
  skipped: string[]
  focusId: string | null
  undoStack: UndoEntry[]
  gateway: ShopGateway | null

  /** `units` = cuántas se meten si son menos que las pedidas («4 de 6»); sin él, todas. */
  putInCart: (id: string, priceCents: number | null, units?: number) => void
  skip: (id: string) => void
  markMissing: (id: string) => void
  /** Devuelve a pendiente un producto que estaba en el carro o sin existencias. */
  reopen: (id: string) => void
  focus: (id: string | null) => void
  undo: () => string | null
  /** Termina la compra y limpia lo que era solo de este dispositivo. */
  finish: () => void

  // Los usa `state/sync.ts` y la lista de ejemplo para alimentar el almacén.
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

/** Aplica estados a la lista local (solo en la lista de ejemplo). */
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
  /** La lista de ejemplo recuerda los precios al instante; la real los guarda al terminar. */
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
        // Solo es parcial si se mete al menos una y menos de las pedidas.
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
          // Encargos en directo: lo que añade otro miembro mientras compro se destaca en mi cola.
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

/** La compra real: arranca vacía hasta que `sync` conecta el hogar. */
export const useShopSession = createShopStore({
  storeName: 'Mi súper',
  items: () => [],
  prices: () => ({}),
  ready: false,
  rememberPricesLocally: false,
})

/** Lista de ejemplo del onboarding: datos inventados, solo en memoria. */
export const useDemoSession = createShopStore({
  storeName: 'Lista de ejemplo',
  items: createDemoItems,
  prices: createDemoPrices,
  ready: true,
  rememberPricesLocally: true,
})

export type ShopSessionHook = typeof useShopSession
