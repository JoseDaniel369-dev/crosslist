/**
 * Sección del súper para un producto escrito a mano.
 *
 * Orden de búsqueda:
 * 1. La memoria del hogar (lo que ya se ha elegido para ese producto).
 * 2. El diccionario `data/products.es.json`, con la frase más larga que
 *    empiece el nombre ("tomate frito casero" → "tomate frito", y si no,
 *    "tomate"). Incluye el nombre exacto y la primera palabra.
 * 3. El diccionario, con frases que empiezan más adelante ("botella de agua"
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
  /** Nombre normalizado → sección. */
  bySection: Map<string, SectionId>
  /** Nombres normalizados que aparecen en más de una sección (gana la primera). */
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

/** Un producto del diccionario, tal como se escribe y ya normalizado (para sugerencias). */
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
 * @param memory Secciones elegidas por el hogar, por nombre normalizado
 *   (`normalizeName`). La capa `src/api` la construye desde `ProductMemory`.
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
