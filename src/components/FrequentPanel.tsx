import { Check, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { frequentProducts } from '../domain/frequent'
import type { ParsedItem } from '../domain/parseList'
import type { Item, ProductMemory } from '../domain/types'
import { PRIMARY, THUMB_ZONE_ABOVE_NAV } from './buttons'
import { countLabel } from '../domain/plural'

interface FrequentPanelProps {
  products: Iterable<ProductMemory>
  items: readonly Item[]
  onAdd: (items: ParsedItem[]) => void
  onClose: () => void
}

/**
 * «Lo de siempre»: what the household buys most, one tap away. An added product stays in its row
 * with a mark, so it does not lose its place or get added twice.
 */
export function FrequentPanel({ products, items, onAdd, onClose }: FrequentPanelProps) {
  const pending = useMemo(
    () => new Set(items.filter((it) => it.status === 'pending').map((it) => it.normName)),
    [items],
  )
  // The offered list is frozen when opened: adding one does not make it vanish from under the finger.
  const [offered] = useState(() => frequentProducts(products, pending, 24))
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set())

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold">Lo de siempre</h1>
      <p className="mt-1 text-[16px] font-semibold text-ink-2">Lo que más compráis, a un toque.</p>

      {offered.length === 0 ? (
        <p className="mt-6 text-[17px] font-semibold text-ink-2">
          Todavía no hay nada que se repita. Cuando termines un par de compras, aquí aparecerán los
          productos que compras una y otra vez.
        </p>
      ) : (
        <ul className="mt-4">
          {offered.map((p) => {
            const done = added.has(p.normName)
            return (
              <li key={p.normName} className="border-t-[1.5px] border-rule last:border-b-[1.5px]">
                <button
                  type="button"
                  aria-disabled={done}
                  onClick={() => {
                    if (done) return
                    onAdd([{ name: p.name, qty: null, unit: null }])
                    setAdded(new Set(added).add(p.normName))
                  }}
                  className="flex min-h-14 w-full items-center gap-3 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
                >
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center">
                    {done ? (
                      <Check className="size-6 text-cart-ink" strokeWidth={3} />
                    ) : (
                      <Plus className="size-6" strokeWidth={3} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 py-2 text-[18px] leading-snug font-bold break-words">
                    {p.name}
                    {done && <span className="sr-only"> (añadido)</span>}
                  </span>
                  <span className="shrink-0 text-[15px] font-semibold text-ink-2 tabular-nums">
                    {p.timesBought} {p.timesBought === 1 ? 'vez' : 'veces'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className={THUMB_ZONE_ABOVE_NAV}>
        <button type="button" onClick={onClose} className={PRIMARY}>
          {added.size > 0 ? `Listo · ${countLabel(added.size, 'añadido', 'añadidos')}` : 'Listo'}
        </button>
      </div>
    </div>
  )
}
