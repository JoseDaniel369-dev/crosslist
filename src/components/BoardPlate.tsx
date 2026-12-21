import { RollingText } from './RollingText'

interface BoardPlateProps {
  /** Plate text; shown in upper case, as on the departures board. */
  title: string
  /** Figure or value on the right (rolls when it changes). Decorative: the screen already says it in text. */
  value?: string
  /** Whether the plate is the screen's `h1`. Otherwise it is a group with an accessible name. */
  asHeading?: boolean
  /** Accessible name when it is not a heading («3 productos por comprar»). */
  label?: string
}

const TITLE =
  'min-w-0 truncate font-flap text-[32px] leading-none font-extrabold tracking-[0.02em] uppercase'

/**
 * Screen header plate: a single line on the board background. It is not
 * the target board (no flaps, no second row): it only carries the board's
 * language to the other screens. Fixed height, so it moves nothing when it changes.
 */
export function BoardPlate({ title, value, asHeading = false, label }: BoardPlateProps) {
  return (
    <div
      role={asHeading ? undefined : 'group'}
      aria-label={asHeading ? undefined : (label ?? title)}
      className="flex h-14 items-center justify-between gap-3 rounded-[22px] bg-board px-5 text-flap-ink"
    >
      {asHeading ? (
        <h1 className={TITLE}>{title}</h1>
      ) : (
        <p aria-hidden="true" className={TITLE}>
          {title}
        </p>
      )}
      {value && (
        <p
          aria-hidden="true"
          className="shrink-0 font-flap text-[30px] leading-none font-extrabold text-board-ink-2 uppercase"
        >
          <RollingText value={value} />
        </p>
      )}
    </div>
  )
}
