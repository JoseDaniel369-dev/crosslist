interface Segment {
  /** Accessible text of the segment («Precio: 40 de 40 pts»). */
  label: string
  /** 0–1: how much of the segment is filled. */
  fill: number
}

/**
 * Segmented bar like the section strip (4 px radius, 22 px tall).
 * Each segment grows from the left; the fill is `ink`, the empty part only an
 * outline, so it reads without color. The value is always written next to it.
 */
export function SegmentBar({ segments, label }: { segments: readonly Segment[]; label: string }) {
  return (
    <ol
      aria-label={label}
      className="grid h-[22px] items-center gap-1"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, segments.length)}, minmax(0, 1fr))` }}
    >
      {segments.map((s, i) => (
        <li
          key={i}
          className="relative h-[22px] overflow-hidden rounded-[4px] border-[1.5px] border-outline"
        >
          <span className="sr-only">{s.label}</span>
          <span
            aria-hidden="true"
            className="grow-x absolute inset-0 bg-ink"
            style={
              {
                '--i': i,
                transform: `scaleX(${Math.max(0, Math.min(1, s.fill))})`,
              } as React.CSSProperties
            }
          />
        </li>
      ))}
    </ol>
  )
}
