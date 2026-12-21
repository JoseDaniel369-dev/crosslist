import { useEffect, useState } from 'react'
import { useReducedMotion } from '../lib/useReducedMotion'
import { RollingText } from './RollingText'

/**
 * A figure that rolls in from zeros: it starts with every digit at 0 and, after `delayMs`
 * (the time the board takes to turn), moves to the real value. With reduced motion it appears whole.
 */
export function CountUp({ value, delayMs = 300 }: { value: string; delayMs?: number }) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState<string | null>(null)
  useEffect(() => {
    if (reduced) return
    const id = setTimeout(() => setShown(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs, reduced])
  const text = reduced || shown !== null ? (reduced ? value : shown!) : value.replace(/\d/g, '0')
  return <RollingText value={text} />
}
