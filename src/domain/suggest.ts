/**
 * Autocompletado al añadir un producto: primero lo que el hogar ya ha
 * comprado (lo más frecuente arriba) y después el diccionario. Lo que ya está
 * en la lista no se vuelve a sugerir.
 */
import type { SectionId } from '../data/sections'
import { DICTIONARY_ENTRIES } from './categorize'
import { normalizeName } from './normalize'
import type { ProductMemory } from './types'

export interface Suggestion {
  name: string
  sectionId: SectionId
  source: 'history' | 'dictionary'
}

interface Candidate extends Suggestion {
  normName: string
  weight: number
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1)
}

/** 0 = empieza por la búsqueda, 1 = alguna palabra empieza por ella, null = no coincide. */
function matchRank(normName: string, query: string): 0 | 1 | null {
  if (normName.startsWith(query)) return 0
  return normName.split(' ').some((word) => word.startsWith(query)) ? 1 : null
}

export function suggest(
  query: string,
  history: Iterable<ProductMemory>,
  onList: ReadonlySet<string>,
  limit = 6,
): Suggestion[] {
  const q = normalizeName(query)
  if (!q) return []

  const found = new Map<string, Candidate & { rank: 0 | 1 }>()

  for (const product of history) {
    const rank = matchRank(product.normName, q)
    if (rank === null || onList.has(product.normName)) continue
    found.set(product.normName, {
      name: product.displayName,
      normName: product.normName,
      sectionId: product.sectionId,
      source: 'history',
      weight: product.timesBought,
      rank,
    })
  }

  for (const entry of DICTIONARY_ENTRIES) {
    if (!entry.normName || found.has(entry.normName) || onList.has(entry.normName)) continue
    const rank = matchRank(entry.normName, q)
    if (rank === null) continue
    found.set(entry.normName, {
      name: capitalize(entry.name),
      normName: entry.normName,
      sectionId: entry.sectionId,
      source: 'dictionary',
      weight: 0,
      rank,
    })
  }

  return [...found.values()]
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(b.source === 'history') - Number(a.source === 'history') ||
        b.weight - a.weight ||
        a.normName.length - b.normName.length ||
        a.normName.localeCompare(b.normName, 'es'),
    )
    .slice(0, limit)
    .map(({ name, sectionId, source }) => ({ name, sectionId, source }))
}
