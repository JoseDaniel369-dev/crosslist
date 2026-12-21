import { useEffect, useState } from 'react'
import { formatClock, formatRemaining, remainingMs } from '../domain/pace'

interface TripClockProps {
  /** Epoch ms en que empezó la compra. */
  startedAt: number
  resolved: number
  pending: number
}

/**
 * Cronómetro de la compra y tiempo restante según tu ritmo. Es el único componente que se repinta
 * cada segundo, para que el resto de la pantalla no tenga que hacerlo. El texto visible es un
 * cronómetro con cifras tabulares; el lector de pantalla no lo anuncia cada segundo.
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
