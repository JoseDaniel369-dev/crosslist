import { Check } from 'lucide-react'
import { getSection } from '../data/sections'
import type { SectionProgress } from '../domain/progress'

const STATE_TEXT = {
  done: 'completada',
  current: 'ahora',
  upcoming: 'pendiente',
} as const

/**
 * Tira de celdas: una por sección con productos, en orden de recorrido.
 * Hecha = negra con ✓, actual = amarilla, pendiente = solo contorno. Todas a la
 * misma altura, en una sola línea de rejilla. El ✓ y el contorno distinguen los
 * estados sin color; en alto contraste la actual lleva además un anillo interior.
 */
export function SectionStrip({ sections }: { sections: readonly SectionProgress[] }) {
  return (
    <ol
      aria-label="Secciones del recorrido"
      className="grid h-[22px] items-center gap-1"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, sections.length)}, minmax(0, 1fr))` }}
    >
      {sections.map((s) => (
        <li
          key={s.sectionId}
          className={
            s.state === 'done'
              ? 'grid h-[22px] place-items-center rounded-[4px] bg-ink text-concourse'
              : s.state === 'current'
                ? 'h-[22px] rounded-[4px] bg-signal shadow-[inset_0_0_0_3px_var(--c-strip-ring)]'
                : 'h-[22px] rounded-[4px] border-[1.5px] border-outline'
          }
        >
          {s.state === 'done' && <Check aria-hidden className="size-3.5" strokeWidth={3.25} />}
          <span className="sr-only">
            {getSection(s.sectionId).name}: {STATE_TEXT[s.state]}
          </span>
        </li>
      ))}
    </ol>
  )
}
