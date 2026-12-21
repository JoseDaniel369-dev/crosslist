import { useEffect, useState } from 'react'
import { formatClock, formatRemaining, remainingMs } from '../domain/pace'

interface TripClockProps {
  /** Epoch ms when the trip started. */
  startedAt: number
  resolved: number
  pending: number
}

/**
 * Trip timer and time left based on your pace. It is the only component that repaints
 * every second, so the rest of the screen does not have to. The visible text is a
 * timer with tabular figures; the screen reader does not announce it every second.
 */
export function TripClock({ startedAt, resolved, pending }: TripClockProps) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const elapsed = Math.max(now - startedAt, 0)
  const left = remainingMs(elapsed, resolved, pending)
  return (
    <span className="tabular-nums">
      <span className="sr-only">Llevas </span>
      {formatClock(elapsed)}
      {left !== null && pending > 0 && (
        <>
          {' · '}
          <span className="sr-only">te quedan unos </span>
          {formatRemaining(left)}
        </>
      )}
    </span>
  )
}
