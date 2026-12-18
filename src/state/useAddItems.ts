import { useCallback, useMemo } from 'react'
import { addItems, editItem } from '../api/items'
import type { SectionId } from '../data/sections'
import { planAdd, type AddPlan } from '../domain/addItems'
import type { ParsedItem } from '../domain/parseList'
import { suggest, type Suggestion } from '../domain/suggest'
import type { Item } from '../domain/types'
import { useApp } from './app'

/**
 * Añadir productos a la lista del hogar, común a la Lista y al Modo Objetivo:
 * clasifica con la memoria del hogar, suma cantidad a lo que ya estaba pendiente
 * y sugiere desde el historial y el diccionario.
 */
export function useAddItems(items: readonly Item[]) {
  const uid = useApp((s) => s.uid)
  const hid = useApp((s) => s.householdId)
  const products = useApp((s) => s.products)

  /** Sección aprendida por el hogar para cada producto: manda sobre el diccionario. */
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

  /** Crea lo nuevo y suma cantidad a lo que ya estaba pendiente. Devuelve el plan aplicado. */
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
