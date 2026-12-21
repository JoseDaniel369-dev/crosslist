import { useId, useMemo } from 'react'
import { getSection, type SectionId } from '../data/sections'
import { planAdd } from '../domain/addItems'
import { groupBySection } from '../domain/ordering'
import { parseList } from '../domain/parseList'
import type { Item } from '../domain/types'
import { itemAmount } from './itemText'
import { MINOR, PRIMARY, THUMB_ZONE_ABOVE_NAV } from './buttons'

interface PastePanelProps {
  text: string
  onText: (text: string) => void
  items: readonly Item[]
  memory: ReadonlyMap<string, SectionId>
  order: readonly SectionId[]
  onConfirm: (text: string) => void
  onCancel: () => void
}

/**
 * Paste a list (WhatsApp, notes): you see how it will be understood before
 * adding it, already sorted into sections. What is already pending adds
 * quantity instead of being repeated.
 */
export function PastePanel({
  text,
  onText,
  items,
  memory,
  order,
  onConfirm,
  onCancel,
}: PastePanelProps) {
  const id = useId()
  const plan = useMemo(() => planAdd(items, parseList(text), memory), [items, text, memory])
  const groups = useMemo(
    () =>
      groupBySection(
        plan.creates.map((c, i) => ({ ...c, addedAt: i })),
        order,
      ),
    [plan.creates, order],
  )
  const total = plan.creates.length + plan.merges.length

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold">Pegar lista</h1>
      <label htmlFor={id} className="mt-4 block text-[15px] font-bold text-ink-2">
        Un producto por línea, o separados por comas
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => onText(e.target.value)}
        rows={5}
        maxLength={5000}
        autoComplete="off"
        autoFocus
        placeholder={'2 leches\npan\ntomates 1 kg'}
        className="mt-1.5 w-full resize-y rounded-xl border-[1.5px] border-outline bg-concourse px-3.5 py-3 text-[18px] leading-snug font-semibold text-ink placeholder:text-ink-2 focus-visible:outline-3 focus-visible:outline-offset-2"
      />

      <div aria-live="polite" className="mt-4">
        {total === 0 ? (
          <p className="text-[16px] font-semibold text-ink-2">
            {text.trim() ? 'No se ha encontrado ningún producto.' : 'Aquí verás cómo se entiende.'}
          </p>
        ) : (
          <>
            {groups.map((g) => (
              <section key={g.sectionId} className="mb-4">
                <h2 className="text-[17px] font-extrabold">{getSection(g.sectionId).name}</h2>
                <ul className="mt-1">
                  {g.items.map((it) => (
                    <li
                      key={it.normName + (it.unit ?? '')}
                      className="flex min-h-11 items-center gap-3 border-t-[1.5px] border-rule py-1.5 text-[17px] font-semibold"
                    >
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{it.name}</span>
                      <span className="shrink-0 text-ink-2 tabular-nums">{itemAmount(it)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {plan.merges.length > 0 && (
              <section className="mb-4">
                <h2 className="text-[17px] font-extrabold">Ya estaban: se suma la cantidad</h2>
                <ul className="mt-1">
                  {plan.merges.map((m) => (
                    <li
                      key={m.id}
                      className="flex min-h-11 items-center gap-3 border-t-[1.5px] border-rule py-1.5 text-[17px] font-semibold"
                    >
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{m.name}</span>
                      <span className="shrink-0 text-ink-2 tabular-nums">× {m.qty}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      <div className={THUMB_ZONE_ABOVE_NAV}>
        <button
          type="button"
          onClick={() => onConfirm(text)}
          disabled={total === 0}
          className={PRIMARY}
        >
          {total === 0 ? 'Añadir' : total === 1 ? 'Añadir 1 producto' : `Añadir ${total} productos`}
        </button>
        <button type="button" onClick={onCancel} className={`${MINOR} mt-3 w-full`}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
