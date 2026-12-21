interface Segment {
  /** Texto accesible del tramo («Precio: 40 de 40 pts»). */
  label: string
  /** 0–1: cuánto del tramo está lleno. */
  fill: number
}

/**
 * Barra de tramos como la tira de secciones (4 px de radio, 22 px de alto).
 * Cada tramo crece desde la izquierda; el relleno es `ink`, el vacío solo
 * contorno, así que se lee sin color. El valor siempre va escrito al lado.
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
