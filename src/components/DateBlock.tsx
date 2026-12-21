/** Bloque de fecha del panel: día grande y mes corto. Decorativo: la fecha completa va escrita al lado. */
export function DateBlock({ day, month }: { day: string; month: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-14 shrink-0 place-items-center content-center rounded-[12px] bg-board text-flap-ink"
    >
      <span className="font-flap text-[30px] leading-[0.9] font-extrabold tabular-nums">{day}</span>
      <span className="font-flap text-[15px] leading-none font-bold tracking-[0.04em] text-board-ink-2 uppercase">
        {month}
      </span>
    </span>
  )
}
