/**
 * La lista como texto para mandarla por WhatsApp o pegarla en notas. Cada
 * sección es una línea que acaba en «:» (al pegarla de vuelta, `parseList`
 * ignora esas líneas) y cada producto una viñeta.
 */
import { getSection, type SectionId } from '../data/sections'
import { sortByRoute } from './ordering'
import type { Item } from './types'

const MEASURE = /^\d+(?:[.,]\d+)?\s?(?:kg|g|L|ml|cl)$/

function line(item: Item): string {
  const parts = [item.name]
  if (item.qty && item.qty > 1) parts.push(`x${item.qty}`)
  let text = parts.join(' ')
  if (item.unit) text += MEASURE.test(item.unit) ? ` ${item.unit}` : ` (${item.unit})`
  if (item.note) text += ` · ${item.note}`
  return `- ${text}`
}

/** Los productos pendientes, agrupados por sección en el orden del recorrido. */
export function formatListText(
  items: readonly Item[],
  order: readonly SectionId[],
  title: string,
): string {
  const pending = sortByRoute(
    items.filter((it) => it.status === 'pending'),
    order,
  )
  const blocks: string[] = []
  let current: SectionId | null = null
  for (const item of pending) {
    if (item.sectionId !== current) {
      current = item.sectionId
      blocks.push(`\n${getSection(current).name}:`)
    }
    blocks.push(line(item))
  }
  return `${title}\n${blocks.join('\n')}`.trim()
}
