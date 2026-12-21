const COUNT = 22
const COLORS = ['bg-signal', 'bg-flap-ink', 'bg-cart'] as const

/** Fixed pieces (no randomness in render): a fan upwards that falls a little. */
const PIECES = Array.from({ length: COUNT }, (_, i) => {
  const spread = (i / (COUNT - 1) - 0.5) * 2 // -1 … 1
  const angle = (-90 + spread * 62) * (Math.PI / 180)
  const distance = 70 + ((i * 37) % 60)
  return {
    dx: Math.round(Math.cos(angle) * distance * 1.5),
    dy: Math.round(Math.sin(angle) * distance + 26),
    rot: ((i * 53) % 360) - 180,
    delay: (i % 6) * 18,
    width: 6 + (i % 3) * 2,
    color: COLORS[i % COLORS.length]!,
  }
})

/**
 * Short burst of confetti over the board when the trip is finished. Decorative
 * (aria-hidden) and not interactive; with reduced motion it is not even painted.
 */
export function ConfettiBurst() {
  return (
    <div
      aria-hidden="true"
      className="confetti pointer-events-none absolute inset-x-0 top-1/2 z-10 h-0 overflow-visible"
    >
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`confetti__piece absolute left-1/2 block rounded-[2px] ${p.color}`}
          style={
            {
              width: p.width,
              height: p.width * 1.6,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              '--delay': `${p.delay}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
