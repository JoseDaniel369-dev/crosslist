/** Estadísticas del historial: se calculan en el cliente a partir de las compras terminadas. */
import type { Trip } from './types'

/** Solo cuentan las compras cerradas (con `endedAt`). */
function finished(trips: readonly Trip[]): (Trip & { endedAt: number })[] {
  return trips.filter((t): t is Trip & { endedAt: number } => t.endedAt !== null)
}

/** Clave `AAAA-MM` en la hora local del dispositivo. */
export function monthKey(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const label = new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(
    new Date(year!, (month ?? 1) - 1, 1),
  )
  const clean = label.replace('.', '')
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

export interface MonthSpend {
  key: string
  totalCents: number
  trips: number
}

/** Gasto de los últimos `months` meses (el actual incluido), con ceros donde no hubo compras. */
export function spendByMonth(trips: readonly Trip[], now: number, months = 6): MonthSpend[] {
  const keys: string[] = []
  const base = new Date(now)
  for (let i = months - 1; i >= 0; i--) {
    keys.push(monthKey(new Date(base.getFullYear(), base.getMonth() - i, 1).getTime()))
  }
  const byKey = new Map(keys.map((key) => [key, { key, totalCents: 0, trips: 0 }]))
  for (const t of finished(trips)) {
    const slot = byKey.get(monthKey(t.endedAt))
    if (slot) {
      slot.totalCents += t.totalCents
      slot.trips += 1
    }
  }
  return keys.map((key) => byKey.get(key)!)
}

export interface StoreSpend {
  storeId: string
  totalCents: number
  trips: number
}

export function spendByStore(trips: readonly Trip[]): StoreSpend[] {
  const byStore = new Map<string, StoreSpend>()
  for (const t of finished(trips)) {
    const slot = byStore.get(t.storeId) ?? { storeId: t.storeId, totalCents: 0, trips: 0 }
    slot.totalCents += t.totalCents
    slot.trips += 1
    byStore.set(t.storeId, slot)
  }
  return [...byStore.values()].sort((a, b) => b.totalCents - a.totalCents)
}

export interface TopProduct {
  normName: string
  count: number
}

/** Los productos que más aparecen en las compras (una vez por compra). */
export function topProducts(trips: readonly Trip[], limit = 5): TopProduct[] {
  const counts = new Map<string, number>()
  for (const t of finished(trips)) {
    for (const normName of new Set(t.sequence.map((s) => s.normName))) {
      counts.set(normName, (counts.get(normName) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([normName, count]) => ({ normName, count }))
    .sort((a, b) => b.count - a.count || a.normName.localeCompare(b.normName, 'es'))
    .slice(0, limit)
}

/** Gasto medio por compra (céntimos, redondeado) o `null` si aún no hay compras. */
export function averageSpend(trips: readonly Trip[]): number | null {
  const list = finished(trips)
  if (list.length === 0) return null
  return Math.round(list.reduce((sum, t) => sum + t.totalCents, 0) / list.length)
}

/** Productos distintos comprados en una compra, en el orden en que se metieron al carro. */
export function tripProducts(trip: Pick<Trip, 'sequence'>): string[] {
  return [...new Set(trip.sequence.map((s) => s.normName))]
}

/** Compras ya cerradas, de la más reciente a la más antigua. */
export function recentTrips(trips: readonly Trip[]): (Trip & { endedAt: number })[] {
  return finished(trips).sort((a, b) => b.endedAt - a.endedAt)
}

const DAY = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
const HOUR = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

/** «sáb, 13 dic». */
export function formatTripDay(at: number): string {
  const text = DAY.format(at).replaceAll('.', '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** «18:30». */
export function formatTripHour(at: number): string {
  return HOUR.format(at)
}

const WEEKDAY = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })

/** Para el bloque de fecha de una compra: día, mes corto y día de la semana, en hora local. */
export function tripDateBlock(at: number): { day: string; month: string; weekday: string } {
  const weekday = WEEKDAY.format(at)
  return {
    day: String(new Date(at).getDate()),
    month: monthLabel(monthKey(at)),
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
  }
}
