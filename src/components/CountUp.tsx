import { useEffect, useState } from 'react'
import { useReducedMotion } from '../lib/useReducedMotion'
import { RollingText } from './RollingText'

/**
 * Cifra que entra rodando desde ceros: empieza con todos los dígitos a 0 y, pasado `delayMs`
 * (lo que tarda el panel en girar), pasa al valor real. Con movimiento reducido, sale ya entera.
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
