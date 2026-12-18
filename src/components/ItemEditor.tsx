import { Minus, Plus, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { SECTIONS, getSection, type SectionId } from '../data/sections'
import { MAX_NAME, MAX_QTY, MAX_UNIT } from '../domain/addItems'
import type { Item } from '../domain/types'
import { MINOR } from './buttons'
import { TextField } from './TextField'

export interface ItemChanges {
  name?: string
  qty?: number | null
  unit?: string | null
  note?: string | null
  sectionId?: SectionId
}

interface ItemEditorProps {
  item: Item
  order: readonly SectionId[]
  onChange: (changes: ItemChanges) => void
  onDelete: () => void
  onClose: () => void
}

const STEP_BUTTON =
  'grid size-14 place-items-center rounded-xl border-[1.5px] border-outline transition-transform duration-120 ease-out active:scale-95 disabled:opacity-40 disabled:active:scale-100'

/**
 * Edición del producto en su sitio, debajo de su fila. Los textos se guardan
 * al salir del campo y la cantidad y la sección, al instante.
 */
export function ItemEditor({ item, order, onChange, onDelete, onClose }: ItemEditorProps) {
  const sectionId = useId()
  const [name, setName] = useState(item.name)
  const [unit, setUnit] = useState(item.unit ?? '')
  const [note, setNote] = useState(item.note ?? '')
  const qty = item.qty ?? 1

  function commitName() {
    const clean = name.trim()
    if (!clean) setName(item.name)
    else if (clean !== item.name) onChange({ name: clean })
  }
  function commitUnit() {
    const clean = unit.trim() || null
    if (clean !== item.unit) onChange({ unit: clean })
  }
  function commitNote() {
    const clean = note.trim() || null
    if (clean !== item.note) onChange({ note: clean })
  }
  const setQty = (next: number) => onChange({ qty: next <= 1 ? null : Math.min(next, MAX_QTY) })

  const blurOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur()
  }

  return (
    <div className="enter space-y-4 pb-5 pl-1">
      <TextField
        label="Nombre"
        value={name}
        onChange={setName}
        onBlur={commitName}
        onKeyDown={blurOnEnter}
        maxLength={MAX_NAME}
        enterKeyHint="done"
      />

      <div className="flex items-end gap-3">
        <div>
          <p className="text-[15px] font-bold text-ink-2">Cantidad</p>
          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQty(qty - 1)}
              disabled={qty <= 1}
              aria-label="Una unidad menos"
              className={STEP_BUTTON}
            >
              <Minus aria-hidden className="size-6" strokeWidth={2.75} />
            </button>
            <p
              aria-live="polite"
              className="w-10 text-center text-[24px] font-extrabold tabular-nums"
            >
              {qty}
            </p>
            <button
              type="button"
              onClick={() => setQty(qty + 1)}
              disabled={qty >= MAX_QTY}
              aria-label="Una unidad más"
              className={STEP_BUTTON}
            >
              <Plus aria-hidden className="size-6" strokeWidth={2.75} />
            </button>
          </div>
        </div>
        <TextField
          label="Medida"
          value={unit}
          onChange={setUnit}
          onBlur={commitUnit}
          onKeyDown={blurOnEnter}
          maxLength={MAX_UNIT}
          placeholder="1 kg, docena…"
          enterKeyHint="done"
          className="min-w-0 flex-1"
        />
      </div>

      <TextField
        label="Nota"
        value={note}
        onChange={setNote}
        onBlur={commitNote}
        onKeyDown={blurOnEnter}
        maxLength={200}
        placeholder="Marca, tamaño, sin gluten…"
        enterKeyHint="done"
      />

      <div>
        <label htmlFor={sectionId} className="block text-[15px] font-bold text-ink-2">
          Sección del súper
        </label>
        <select
          id={sectionId}
          value={item.sectionId}
          onChange={(e) => onChange({ sectionId: e.target.value as SectionId })}
          className="mt-1.5 h-14 w-full rounded-xl border-[1.5px] border-outline bg-concourse px-3 text-[18px] font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          {order.map((id) => (
            <option key={id} value={id}>
              {getSection(id).name}
            </option>
          ))}
          {SECTIONS.filter((s) => !order.includes(s.id)).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={onDelete} className={`${MINOR} flex-1 text-missing-ink`}>
          <Trash2 aria-hidden className="size-5" strokeWidth={2.5} />
          Quitar
        </button>
        <button type="button" onClick={onClose} className={`${MINOR} flex-1`}>
          Listo
        </button>
      </div>
    </div>
  )
}
