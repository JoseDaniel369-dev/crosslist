import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { DEFAULT_FLAP_BOX, planFlaps } from './flapLayout'

/** Maximum cascade delay: at 180 ms per flap, the whole board turns in under 300 ms. */
const MAX_STAGGER_MS = 110
const STAGGER_MS = 12
const FALL_MS = 80

interface FlapTileProps {
  char: string
  delay: number
  reduced: boolean
}

/**
 * One flap. When the letter changes, the top leaf (previous letter) falls and the
 * bottom one (new letter) lands. If another letter arrives mid-turn, the
 * turn starts again from the letter being shown.
 */
const FlapTile = memo(function FlapTile({ char, delay, reduced }: FlapTileProps) {
  // State derived from props: remembers the previous letter without effects.
  const [flip, setFlip] = useState({ cur: char, prev: ' ', n: 1 })
  if (flip.cur !== char) setFlip({ cur: char, prev: flip.cur, n: flip.n + 1 })

  if (reduced) {
    return (
      <span className="flap">
        <span className="flap__half flap__half--top">
          <span key={flip.n} className="flap__glyph flap__glyph--fade">
            {char}
          </span>
        </span>
        <span className="flap__half flap__half--bottom">
          <span key={flip.n} className="flap__glyph flap__glyph--fade">
            {char}
          </span>
        </span>
      </span>
    )
  }

  const animating = flip.prev !== flip.cur
  return (
    <span className="flap">
      <span className="flap__half flap__half--top">
        <span className="flap__glyph">{char}</span>
      </span>
      <span className="flap__half flap__half--bottom">
        <span className="flap__glyph">{animating ? flip.prev : char}</span>
      </span>
      {animating && (
        <>
          <span
            key={`f${flip.n}`}
            className="flap__half flap__half--top flap__leaf flap__leaf--fall"
            style={{ animationDelay: `${delay}ms` }}
          >
            <span className="flap__glyph">{flip.prev}</span>
          </span>
          <span
            key={`r${flip.n}`}
            className="flap__half flap__half--bottom flap__leaf flap__leaf--rise"
            style={{ animationDelay: `${delay + FALL_MS}ms` }}
          >
            <span className="flap__glyph">{char}</span>
          </span>
        </>
      )}
    </span>
  )
})

interface FlapBoardProps {
  text: string
  className?: string
}

/** Fixed-size split-flap board: the text is spread over rows and turns in a cascade when it changes. */
export function FlapBoard({ text, className = '' }: FlapBoardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({
    width: DEFAULT_FLAP_BOX.width,
    height: DEFAULT_FLAP_BOX.height,
  })
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      if (width > 0 && height > 0) setSize({ width, height })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const box = { ...DEFAULT_FLAP_BOX, width: size.width, height: size.height }
  const plan = planFlaps(text, box)
  const chars = plan.rows.join('')
  const flipping = Math.max(1, chars.length - 1)
  const stagger = Math.min(STAGGER_MS, MAX_STAGGER_MS / flipping)

  const gridStyle = {
    gridTemplateColumns: `repeat(${plan.cols}, ${plan.tileW}px)`,
    gridAutoRows: `${plan.tileH}px`,
    columnGap: box.gap,
    rowGap: box.rowGap,
    '--tile-h': `${plan.tileH}px`,
    '--flap-font': `${plan.fontSize}px`,
    '--tile-w': `${plan.tileW}px`,
  } as CSSProperties

  return (
    <div ref={ref} className={`grid content-center ${className}`} aria-hidden="true">
      <div className="grid" style={gridStyle}>
        {[...chars].map((c, i) => (
          <FlapTile key={i} char={c} delay={Math.round(i * stagger)} reduced={reduced} />
        ))}
      </div>
    </div>
  )
}
