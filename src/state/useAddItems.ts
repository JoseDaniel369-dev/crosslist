import { useCallback, useMemo } from 'react'
import { addItems, editItem } from '../api/items'
import type { SectionId } from '../data/sections'
import { planAdd, type AddPlan } from '../domain/addItems'
import type { ParsedItem } from '../domain/parseList'
import { suggest, type Suggestion } from '../domain/suggest'
import type { Item } from '../domain/types'
import { useApp } from './app'

/**
 * Adding products to the household list, shared by the List and target mode:
 * sorts with the household memory, adds quantity to what was already pending
 * and suggests from the history and the dictionary.
 */
export function useAddItems(items: readonly Item[]) {
  const uid = useApp((s) => s.uid)
  const hid = useApp((s) => s.householdId)
  const products = useApp((s) => s.products)

  /** Section learned by the household for each product: it beats the dictionary. */
  const memory = useMemo(() => {
    const map = new Map<string, SectionId>()
    for (const p of products.values()) map.set(p.normName, p.sectionId)
    return map
  }, [products])

  const pendingNames = useMemo(
    () => new Set(items.filter((it) => it.status === 'pending').map((it) => it.normName)),
    [items],
  )

  const suggestionsFor = useCallback(
    (query: string): Suggestion[] => suggest(query, products.values(), pendingNames),
    [products, pendingNames],
  )

  /** Creates what is new and adds quantity to what was already pending. Returns the applied plan. */
  const add = useCallback(
    (parsed: readonly ParsedItem[]): AddPlan | null => {
      if (!hid || !uid) return null
      const plan = planAdd(items, parsed, memory)
      if (plan.creates.length) addItems(hid, uid, plan.creates)
      for (const m of plan.merges) editItem(hid, m.id, { qty: m.qty })
      return plan
    },
    [hid, uid, items, memory],
  )

  return { memory, suggestionsFor, add, canAdd: Boolean(hid && uid) }
}
