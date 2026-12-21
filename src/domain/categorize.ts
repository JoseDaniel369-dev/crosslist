/**
 * Supermarket section for a product written by hand.
 *
 * Search order:
 * 1. The household memory (what was already chosen for that product).
 * 2. The `data/products.es.json` dictionary, with the longest phrase that
 *    starts the name ("tomate frito casero" → "tomate frito", and otherwise
 *    "tomate"). It includes the exact name and the first word.
 * 3. The dictionary, with phrases that start later on ("botella de agua"
 *    → "agua"), de izquierda a derecha.
 * 4. "Otros".
 */
import products from '../data/products.es.json'
import type { SectionId } from '../data/sections'
import { normalizeName } from './normalize'

export type CategorySource = 'memory' | 'dictionary' | 'fallback'

export interface Category {
  sectionId: SectionId
  source: CategorySource
}

type Dictionary = Partial<Record<SectionId, readonly string[]>>

export interface CategoryIndex {
  /** Normalized name → section. */
  bySection: Map<string, SectionId>
  /** Normalized names that appear in more than one section (the first one wins). */
  conflicts: string[]
}

export function buildCategoryIndex(dictionary: Dictionary): CategoryIndex {
  const bySection = new Map<string, SectionId>()
  const conflicts: string[] = []
  for (const [sectionId, names] of Object.entries(dictionary) as [SectionId, readonly string[]][]) {
    for (const name of names) {
      const key = normalizeName(name)
      if (!key) continue
      const previous = bySection.get(key)
      if (previous === undefined) bySection.set(key, sectionId)
      else if (previous !== sectionId) conflicts.push(key)
    }
  }
  return { bySection, conflicts }
}

const index = buildCategoryIndex(products)

/** A dictionary product, as written and already normalized (for suggestions). */
export interface DictionaryEntry {
  name: string
  normName: string
  sectionId: SectionId
}

export const DICTIONARY_ENTRIES: readonly DictionaryEntry[] = (
  Object.entries(products) as [SectionId, readonly string[]][]
).flatMap(([sectionId, names]) =>
  names.map((name) => ({ name, normName: normalizeName(name), sectionId })),
)

function lookup(words: string[]): SectionId | undefined {
  for (let start = 0; start < words.length; start++) {
    for (let end = words.length; end > start; end--) {
      const section = index.bySection.get(words.slice(start, end).join(' '))
      if (section) return section
    }
  }
  return undefined
}

/**
 * @param memory Sections chosen by the household, by normalized name
 *   (`normalizeName`). The `src/api` layer builds it from `ProductMemory`.
 */
export function categorize(name: string, memory?: ReadonlyMap<string, SectionId>): Category {
  const normName = normalizeName(name)
  if (!normName) return { sectionId: 'otros', source: 'fallback' }

  const remembered = memory?.get(normName)
  if (remembered) return { sectionId: remembered, source: 'memory' }

  const found = lookup(normName.split(' '))
  if (found) return { sectionId: found, source: 'dictionary' }

  return { sectionId: 'otros', source: 'fallback' }
}
