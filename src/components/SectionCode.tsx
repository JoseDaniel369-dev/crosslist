import { sectionCode, type SectionId } from '../data/sections'

/**
 * Chip with the section code, like the one on the board («01 · FRUTAS»).
 * Decorative: the section name is always written next to it.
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
