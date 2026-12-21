import { useEffect, useState } from 'react'

/** La hora actual, refrescada cada `everyMs`: para decidir cosas como «¿sigue comprando?». */
export function useNow(everyMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}
