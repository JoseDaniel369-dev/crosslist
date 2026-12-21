import { useState } from 'react'

interface RollingTextProps {
  value: string
  className?: string
}

/**
 * Text whose changed characters roll in from above (board figures).
 * Positions are counted from the right so the digits do not jitter when going
 * from 9,99 € to 10,00 €. Nothing animates on the first mount.
 */
export function RollingText({ value, className = '' }: RollingTextProps) {
  const [state, setState] = useState({ cur: value, prev: value, n: 0 })
  if (state.cur !== value) setState({ cur: value, prev: state.cur, n: state.n + 1 })

  const chars = [...value]
  const prev = [...state.prev]
  return (
    <span className={`roll ${className}`}>
      {chars.map((c, i) => {
        const fromRight = chars.length - 1 - i
        const before = prev[prev.length - 1 - fromRight]
        const changed = state.n > 0 && before !== c
        return (
          <span key={`${fromRight}-${changed ? state.n : 0}`} className="roll__cell">
            <span className={changed ? 'roll__char roll__char--in' : 'roll__char'}>{c}</span>
          </span>
        )
      })}
    </span>
  )
}
