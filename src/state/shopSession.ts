/**
 * Sesión de compra del Modo Objetivo.
 *
 * De momento los productos viven aquí, en memoria, con la lista de ejemplo.
 * Cuando exista `src/api`, los productos llegarán de Firestore en tiempo real y
 * estas acciones escribirán allí; la sesión seguirá guardando lo que es solo de
 * este dispositivo: saltados, objetivo enfocado y pila de deshacer.
 */
import { create } from 'zustand'
import { createDemoItems, createDemoPrices } from '../data/demoList'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { skip as skipInQueue } from '../domain/queue'
import type { Item, SectionId } from '../domain/types'

type UndoEntry = {
  label: string
  items: Item[]
  skipped: string[]
  focusId: string | null
  prices: Record<string, number>
}

interface ShopSession {
  storeName: string
  sectionOrder: readonly SectionId[]
  items: Item[]
  /** Último precio unitario conocido por nombre normalizado. */
  prices: Record<string, number>
  skipped: string[]
  focusId: string | null
  undoStack: UndoEntry[]

  putInCart: (id: string, priceCents: number | null) => void
  skip: (id: string) => void
  markMissing: (id: string) => void
  focus: (id: string | null) => void
  undo: () => string | null
  restart: () => void
}

const ME = 'yo'

function snapshot(s: ShopSession, label: string): UndoEntry {
  return { label, items: s.items, skipped: s.skipped, focusId: s.focusId, prices: s.prices }
}

function patchItem(items: Item[], id: string, patch: Partial<Item>): Item[] {
  return items.map((it) => (it.id === id ? { ...it, ...patch } : it))
}

export const useShopSession = create<ShopSession>()((set, get) => ({
  storeName: 'Lista de ejemplo',
  sectionOrder: DEFAULT_SECTION_ORDER,
  items: createDemoItems(),
  prices: createDemoPrices(),
  skipped: [],
  focusId: null,
  undoStack: [],

  putInCart: (id, priceCents) => {
    const s = get()
    const item = s.items.find((it) => it.id === id)
    if (!item || item.status !== 'pending') return
    set({
      undoStack: [...s.undoStack, snapshot(s, item.name)].slice(-30),
      items: patchItem(s.items, id, {
        status: 'cart',
        priceCents,
        checkedAt: Date.now(),
        checkedBy: ME,
      }),
      prices: priceCents != null ? { ...s.prices, [item.normName]: priceCents } : s.prices,
      skipped: s.skipped.filter((x) => x !== id),
      focusId: null,
    })
  },

  skip: (id) => {
    const s = get()
    const item = s.items.find((it) => it.id === id)
    if (!item) return
    set({
      undoStack: [...s.undoStack, snapshot(s, item.name)].slice(-30),
      skipped: skipInQueue(s.skipped, id),
      focusId: null,
    })
  },

  markMissing: (id) => {
    const s = get()
    const item = s.items.find((it) => it.id === id)
    if (!item || item.status !== 'pending') return
    set({
      undoStack: [...s.undoStack, snapshot(s, item.name)].slice(-30),
      items: patchItem(s.items, id, { status: 'missing', checkedAt: Date.now(), checkedBy: ME }),
      skipped: s.skipped.filter((x) => x !== id),
      focusId: null,
    })
  },

  focus: (id) => set({ focusId: id }),

  undo: () => {
    const s = get()
    const last = s.undoStack.at(-1)
    if (!last) return null
    set({
      items: last.items,
      skipped: last.skipped,
      focusId: last.focusId,
      prices: last.prices,
      undoStack: s.undoStack.slice(0, -1),
    })
    return last.label
  },

  restart: () => set({ items: createDemoItems(), skipped: [], focusId: null, undoStack: [] }),
}))
