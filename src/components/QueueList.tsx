import { Ban } from 'lucide-react'
import { getSection } from '../data/sections'
import type { Item } from '../domain/types'
import { itemLabel } from './itemText'

const COLS = 'grid grid-cols-[minmax(0,1fr)_88px_92px] items-center gap-2'
const SECTION_TEXT = 'truncate text-xs font-extrabold tracking-[0.08em] text-ink-2 uppercase'

interface QueueListProps {
  items: readonly Item[]
  skipped: readonly string[]
  /** Productos que otro miembro ha añadido durante la compra (id → quién). */
  fresh?: Readonly<Record<string, string>>
  /** "Lo tengo delante": convierte la fila en el objetivo sin reordenar la cola. */
  onPick: (id: string) => void
}

/**
 * Próximas salidas: Producto · Sección · Estado. Cada fila se puede tocar y mide
 * 56 px táctiles (el mínimo del proyecto) + 1,5 de junta.
 */
export function QueueList({ items, skipped, fresh = {}, onPick }: QueueListProps) {
  if (items.length === 0) return null
  return (
    <ul aria-label="Después" className="border-t-[1.5px] border-rule">
      {items.map((it) => {
        const later = skipped.includes(it.id)
        return (
          <li key={it.id} className="border-b-[1.5px] border-rule">
            <button
              type="button"
              onClick={() => onPick(it.id)}
              className={`${COLS} -mx-2 h-14 w-[calc(100%+16px)] rounded-lg px-2 text-left transition-colors duration-150 ease-out focus-visible:-outline-offset-3 active:bg-concourse-2`}
            >
              <span className="truncate text-[16px] font-semibold">
                <span className="sr-only">Lo tengo delante: </span>
                {itemLabel(it)}
              </span>
              <span className={SECTION_TEXT}>{getSection(it.sectionId).short}</span>
              <span className="justify-self-end">
                {later ? (
                  <span className="rounded-[5px] bg-signal px-1.5 py-[3px] text-[12px] font-extrabold tracking-[0.08em] text-on-signal">
                    MÁS TARDE
                  </span>
                ) : fresh[it.id] ? (
                  <span className="rounded-[5px] border-[1.5px] border-ink px-1.5 py-[1px] text-[12px] font-extrabold tracking-[0.08em]">
                    NUEVO
                  </span>
                ) : (
                  <span aria-hidden="true" className="text-[13px] font-extrabold text-ink-2">
                    —
                  </span>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Lo que no había, como filas del panel con su estado. Solo lectura. */
export function MissingList({ items }: { items: readonly Item[] }) {
  if (items.length === 0) return null
  return (
    <ul aria-label="No había">
      {items.map((it) => (
        <li
          key={it.id}
          className={`${COLS} h-12 border-b-[1.5px] border-rule first:border-t-[1.5px]`}
        >
          <span className="truncate text-[16px] font-semibold">{itemLabel(it)}</span>
          <span className={SECTION_TEXT}>{getSection(it.sectionId).short}</span>
          <span className="flex items-center gap-1 justify-self-end text-[12px] font-extrabold tracking-[0.08em] text-missing-ink">
            <Ban aria-hidden className="size-3.5" strokeWidth={3} />
            NO HAY
          </span>
        </li>
      ))}
    </ul>
  )
}
