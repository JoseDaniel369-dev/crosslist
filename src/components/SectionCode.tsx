import { sectionCode, type SectionId } from '../data/sections'

/**
 * Chip con el código de sección, como el que lleva el panel («01 · FRUTAS»).
 * Decorativo: el nombre de la sección siempre va escrito al lado.
 */
export function SectionCode({ id }: { id: SectionId }) {
  return (
    <span
      aria-hidden="true"
      className="inline-grid h-6 min-w-8 place-items-center rounded-[6px] bg-board px-1.5 font-flap text-[18px] leading-none font-extrabold text-flap-ink tabular-nums"
    >
      {sectionCode(id)}
    </span>
  )
}
