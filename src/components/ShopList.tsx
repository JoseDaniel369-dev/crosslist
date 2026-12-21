import { Ban, Check } from 'lucide-react'
import { getSection, type SectionId } from '../data/sections'
import { groupBySection, type Ranks } from '../domain/ordering'
import type { Item } from '../domain/types'
import { itemAmount, itemPartialNote } from './itemText'

interface ShopListProps {
  items: readonly Item[]
  order: readonly SectionId[]
  ranks?: Ranks
  /** Pending → into the cart; in the cart or «no hay» → back to pending. */
  onToggle: (item: Item) => void
  onMissing: (item: Item) => void
}

/**
 * Shopping List view: everything in route order and each product
 * crossed off IN PLACE (it does not jump under the finger). Tapping the row
 * puts it in the cart; tapping it again reopens it. «No hay» is separate, on the right.
 */
export function ShopList({ items, order, ranks, onToggle, onMissing }: ShopListProps) {
  const groups = groupBySection(items, order, ranks)
  if (groups.length === 0) {
    return (
      <p className="mt-6 text-[17px] font-semibold text-ink-2">No hay productos en la lista.</p>
    )
  }
  return (
    <div className="mt-3 mb-[57px] flex-1">
      {groups.map((group) => {
        const resolved = group.items.filter((it) => it.status !== 'pending').length
        return (
          <section key={group.sectionId} className="mb-5">
            <h2 className="flex items-baseline justify-between text-[18px] font-extrabold">
              {getSection(group.sectionId).name}
              <span className="text-[14px] font-bold text-ink-2 tabular-nums">
                {resolved} de {group.items.length}
              </span>
            </h2>
            <ul className="mt-1">
              {group.items.map((item) => {
                const amount = [itemAmount(item), itemPartialNote(item)].filter(Boolean).join(' · ')
                const cart = item.status === 'cart'
                const missing = item.status === 'missing'
                return (
                  <li key={item.id} className="flex items-stretch border-t-[1.5px] border-rule">
                    <button
                      type="button"
                      onClick={() => onToggle(item)}
                      aria-pressed={cart}
                      className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-1 text-left transition-colors duration-120 ease-out active:bg-concourse-2"
                    >
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center">
                        {cart ? (
                          <Check className="size-6 text-cart-ink" strokeWidth={3} />
                        ) : missing ? (
                          <Ban className="size-6 text-missing-ink" strokeWidth={2.75} />
                        ) : (
                          <span className="size-5 rounded-full border-[2px] border-outline" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <span
                          className={`block text-[18px] leading-snug font-bold ${cart ? 'text-ink-2 line-through' : ''}`}
                        >
                          {item.name}
                          {cart && <span className="sr-only"> (en el carro)</span>}
                        </span>
                        {(amount || missing) && (
                          <span className="block text-[15px] leading-snug font-semibold text-ink-2">
                            {missing && (
                              <span className="font-extrabold text-missing-ink">No hay · </span>
                            )}
                            {amount}
                          </span>
                        )}
                      </span>
                    </button>
                    {/* Always takes its space: the row does not change width when crossed off. */}
                    <span className="grid w-14 shrink-0 place-items-center">
                      {item.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => onMissing(item)}
                          aria-label={`No hay: ${item.name}`}
                          className="grid size-14 place-items-center rounded-xl transition-colors duration-120 ease-out active:bg-concourse-2"
                        >
                          <Ban aria-hidden className="size-5 text-ink-2" strokeWidth={2.5} />
                        </button>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
