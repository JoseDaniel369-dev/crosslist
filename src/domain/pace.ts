/**
 * Trip time: timer, pace and estimated time left. Pure functions over
 * milliseconds; the live clock is in `components/TripClock.tsx`.
 */

/** At least this many resolved products are needed for the pace to say anything. */
export const MIN_RESOLVED_FOR_PACE = 3
/** …and at least this much time, to avoid extrapolating from a burst of cross-offs. */
export const MIN_ELAPSED_FOR_PACE_MS = 30_000
/** A trip open for longer than this is from another day: the timer does not count. */
export const MAX_TRIP_MS = 6 * 60 * 60 * 1000

const pad = (n: number) => String(n).padStart(2, '0')

/** Timer: «4:07» or «1:04:07». */
export function formatClock(ms: number): string {
  const total = Math.max(Math.floor(ms / 1000), 0)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Readable duration: «45 s», «23 min», «1 h 05 min». */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(Math.round(ms / 1000), 0)
  if (totalSeconds < 60) return `${totalSeconds} s`
  const totalMinutes = Math.round(totalSeconds / 60)
  if (totalMinutes < 60) return `${totalMinutes} min`
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h} h ${pad(m)} min`
}

/** Milliseconds per resolved product, or `null` if there is no basis to say yet. */
export function paceMsPerItem(elapsedMs: number, resolved: number): number | null {
  if (resolved < MIN_RESOLVED_FOR_PACE || elapsedMs < MIN_ELAPSED_FOR_PACE_MS) return null
  return elapsedMs / resolved
}

/** Estimated time left from your pace on this trip. `null` if it cannot be known yet. */
export function remainingMs(elapsedMs: number, resolved: number, pending: number): number | null {
  const pace = paceMsPerItem(elapsedMs, resolved)
  if (pace === null) return null
  return Math.round(pace * Math.max(pending, 0))
}

/** «~8 min»: the estimate is rounded to minutes (minimum 1). */
export function formatRemaining(ms: number): string {
  return `~${Math.max(Math.round(ms / 60_000), 1)} min`
}

/**
 * When the trip started: the moment saved on this device if it is from today and makes sense and,
 * otherwise, the first cross-off. `null` if nothing has started yet.
 */
export function tripStart(
  savedStart: number | null,
  firstCheckedAt: number | null,
  now: number,
): number | null {
  if (savedStart !== null && now - savedStart >= 0 && now - savedStart <= MAX_TRIP_MS) {
    return savedStart
  }
  return firstCheckedAt
}
