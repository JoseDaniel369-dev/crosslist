import { useEffect, useState } from 'react'

/** The current time, refreshed every `everyMs`: to decide things like «is this person still shopping?». */
export function useNow(everyMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}
