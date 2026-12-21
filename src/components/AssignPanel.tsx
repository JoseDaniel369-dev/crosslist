import { Check, Users } from 'lucide-react'
import { useMemo } from 'react'
import { getSection, type SectionId } from '../data/sections'
import { splitSections } from '../domain/assignment'
import type { Item } from '../domain/types'
import { Avatar } from './Avatar'
import { MINOR, PRIMARY } from './buttons'
import { countLabel } from '../domain/plural'

export interface Shopper {
  uid: string
  name: string
  color: string
  /** What is assigned to them now (empty = everything). */
  assigned: readonly SectionId[]
}

interface AssignPanelProps {
  items: readonly Item[]
  order: readonly SectionId[]
  /** Me first, then whoever is shopping right now. */
  shoppers: readonly Shopper[]
  onApply: (assignments: Record<string, SectionId[]>) => void
  onClear: () => void
  onClose: () => void
}

/**
 * Split the trip between whoever is shopping now: each person takes a stretch of the
 * route and their queue shrinks to it. You see how it would look before applying it.
 */
export function AssignPanel({
  items,
  order,
  shoppers,
  onApply,
  onClear,
  onClose,
}: AssignPanelProps) {
  const groups = useMemo(
    () => splitSections(items, order, shoppers.length),
    [items, order, shoppers.length],
  )
  const hasAssignment = shoppers.some((s) => s.assigned.length > 0)
  const pendingIn = (sections: readonly SectionId[]) =>
    items.filter((it) => it.status === 'pending' && sections.includes(it.sectionId)).length

  function apply() {
    const result: Record<string, SectionId[]> = {}
    shoppers.forEach((s, i) => {
      // If there are more people than stretches, whoever is left without one keeps everything.
      result[s.uid] = groups[i] ?? []
    })
    onApply(result)
  }

  return (
    <div className="mt-3 mb-[57px] flex-1">
      <h2 className="flex items-center gap-2 text-[22px] leading-tight font-extrabold">
        <Users aria-hidden className="size-6" strokeWidth={2.75} />
        Repartir la compra
      </h2>
      <p className="mt-1 text-[16px] font-semibold text-ink-2">
        Cada uno se queda con un tramo del súper y su cola se reduce a él. Quien lo prefiera puede
        volver a ver todo quitando el reparto.
      </p>

      <ul className="mt-4" aria-label="Cómo quedaría">
        {shoppers.map((s, i) => {
          const sections = groups[i]
          return (
            <li key={s.uid} className="border-t-[1.5px] border-rule py-3 last:border-b-[1.5px]">
              <div className="flex items-center gap-3">
                <Avatar name={s.name} color={s.color} size={32} />
                <p className="min-w-0 flex-1 truncate text-[18px] font-extrabold">{s.name}</p>
                {sections && (
                  <p className="shrink-0 text-[15px] font-bold text-ink-2 tabular-nums">
                    {countLabel(pendingIn(sections), 'producto', 'productos')}
                  </p>
                )}
              </div>
              <p className="mt-1 text-[16px] leading-snug font-semibold text-ink-2">
                {sections
                  ? sections
                      .filter((id) => pendingIn([id]) > 0)
                      .map((id) => getSection(id).short)
                      .join(' · ') || 'Sin productos pendientes'
                  : 'Sin tramo: sigue con todo lo que quede'}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 flex flex-col gap-3">
        <button type="button" onClick={apply} className={PRIMARY}>
          <Check aria-hidden className="size-6" strokeWidth={3} />
          Aplicar el reparto
        </button>
        {hasAssignment && (
          <button type="button" onClick={onClear} className={`${MINOR} w-full`}>
            Quitar el reparto
          </button>
        )}
        <button type="button" onClick={onClose} className={`${MINOR} w-full`}>
          Volver
        </button>
      </div>
    </div>
  )
}
