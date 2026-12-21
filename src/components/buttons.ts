/**
 * System buttons (see DESIGN.md → Components → Buttons). They are classes and not
 * a component because they are used on both `<button>` and `<Link>`.
 */

/** Primary action: board yellow, 68 px, full width. */
export const PRIMARY =
  'flex h-[68px] w-full items-center justify-center gap-2.5 rounded-[18px] bg-signal text-[24px] font-extrabold text-on-signal press disabled:opacity-40'

/** Secondary in the thumb zone: 56 px, outline border. */
export const MINOR =
  'flex h-14 min-w-[124px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-outline px-5 text-[17px] font-extrabold press disabled:opacity-40'

/** Thumb zone: stuck to the bottom, with the concourse background, respecting the safe area. */
export const THUMB_ZONE =
  'sticky bottom-0 -mx-4 bg-concourse px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]'

/** Square 56 px header button (back). */
export const BACK_BUTTON =
  '-ml-3.5 grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150 ease-out active:bg-concourse-2'

/**
 * Thumb zone of the screens with a navigation bar: it stays stuck
 * right above it (the bar is 56 px + 1 px border + safe area).
 */
export const THUMB_ZONE_ABOVE_NAV =
  'sticky bottom-[calc(57px+env(safe-area-inset-bottom))] -mx-4 bg-concourse px-4 py-3'

/** Secondary action tile: icon above the text, 56 px, for 2-column grids. */
export const TILE =
  'press flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-outline px-2 text-[15px] leading-none font-extrabold disabled:opacity-40'
