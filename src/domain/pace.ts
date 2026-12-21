/**
 * Tiempo de la compra: cronómetro, ritmo y tiempo restante estimado. Funciones puras sobre
 * milisegundos; el reloj vivo está en `components/TripClock.tsx`.
 */

/** Hacen falta al menos estos productos resueltos para que el ritmo diga algo. */
export const MIN_RESOLVED_FOR_PACE = 3
/** …y al menos este tiempo, para no extrapolar a partir de un tachado en ráfaga. */
export const MIN_ELAPSED_FOR_PACE_MS = 30_000
/** Un viaje que lleva más de esto abierto es de otro día: el cronómetro no cuenta. */
export const MAX_TRIP_MS = 6 * 60 * 60 * 1000

const pad = (n: number) => String(n).padStart(2, '0')

/** Cronómetro: «4:07» o «1:04:07». */
export function formatClock(ms: number): string {
  const total = Math.max(Math.floor(ms / 1000), 0)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Duración para leer: «45 s», «23 min», «1 h 05 min». */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(Math.round(ms / 1000), 0)
  if (totalSeconds < 60) return `${totalSeconds} s`
  const totalMinutes = Math.round(totalSeconds / 60)
  if (totalMinutes < 60) return `${totalMinutes} min`
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h} h ${pad(m)} min`
}

/** Milisegundos por producto resuelto, o `null` si aún no hay base para decirlo. */
export function paceMsPerItem(elapsedMs: number, resolved: number): number | null {
  if (resolved < MIN_RESOLVED_FOR_PACE || elapsedMs < MIN_ELAPSED_FOR_PACE_MS) return null
  return elapsedMs / resolved
}

/** Tiempo restante estimado según tu ritmo de esta compra. `null` si todavía no se puede saber. */
export function remainingMs(elapsedMs: number, resolved: number, pending: number): number | null {
  const pace = paceMsPerItem(elapsedMs, resolved)
  if (pace === null) return null
  return Math.round(pace * Math.max(pending, 0))
}

/** «~8 min»: la estimación se redondea a minutos (mínimo 1). */
export function formatRemaining(ms: number): string {
  return `~${Math.max(Math.round(ms / 60_000), 1)} min`
}

/**
 * Cuándo empezó la compra: el instante guardado en este dispositivo si es de hoy y no es absurdo y,
 * si no, el primer tachado. `null` si todavía no ha empezado nada.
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
