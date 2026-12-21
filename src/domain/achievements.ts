/**
 * Achievements, streaks and records. They are evaluated when each trip finishes, from what was already saved for the
 * household (`Gamification`) and the facts of that trip (`TripFacts`); there is no need to reread the
 * historial entero.
 */
import { isPerfect } from './scoring'

export interface Achievement {
  id: string
  name: string
  description: string
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'primera-compra', name: 'Primera compra', description: 'Terminas tu primera compra.' },
  {
    id: 'sin-olvidos-5',
    name: 'Sin olvidos ×5',
    description: 'Cinco compras sin dejarte nada pendiente.',
  },
  {
    id: 'ruta-perfecta',
    name: 'Ruta perfecta',
    description: 'Una compra de 5 productos o más sin volver a ninguna sección.',
  },
  {
    id: 'presupuesto',
    name: 'Presupuesto cumplido',
    description: 'Terminas dentro del presupuesto que te pusiste.',
  },
  {
    id: 'congelados-al-final',
    name: 'Congelados al final',
    description: 'Lo último que metes al carro son los congelados.',
  },
  { id: 'cien-tachados', name: '100 tachados', description: 'Cien productos al carro en total.' },
  {
    id: 'compra-en-equipo',
    name: 'Compra en equipo',
    description: 'Una compra hecha entre dos personas o más.',
  },
]

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id']

export function getAchievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id)
}

/** What is saved for the household in `meta/gamification`. */
export interface Gamification {
  /** Consecutive weeks with at least one perfect trip. */
  streak: number
  bestStreak: number
  /** ISO week («2026-W50») of the last perfect trip. */
  lastPerfectWeek: string | null
  records: { bestScore?: number; fastestMs?: number; fastestItems?: number }
  counters: { trips: number; purchased: number; noForgetting: number }
  /** Achievement → when it was unlocked (epoch ms). */
  unlocked: Record<string, number>
}

export const EMPTY_GAMIFICATION: Gamification = {
  streak: 0,
  bestStreak: 0,
  lastPerfectWeek: null,
  records: {},
  counters: { trips: 0, purchased: 0, noForgetting: 0 },
  unlocked: {},
}

export interface TripFacts {
  endedAt: number
  score: number
  forgotten: number
  backtracks: number
  /** Products that went into the cart. */
  purchased: number
  durationMs: number | null
  /** Was the budget met? `null` if there was none. */
  budgetMet: boolean | null
  /** Was the last thing into the cart from Frozen (after going through other sections)? */
  frozenLast: boolean
  distinctSections: number
  participants: number
}

export interface Evaluation {
  next: Gamification
  newlyUnlocked: string[]
  newRecords: ('score' | 'fastest')[]
  /** The streak went up with this trip. */
  streakGrew: boolean
}

/** ISO 8601 week in local time: «2026-W50». Weeks start on Monday. */
export function weekKey(ms: number): string {
  const d = new Date(ms)
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day) // Thursday decides the ISO year
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

/** The week before an ISO key. */
export function previousWeek(key: string): string {
  const [yearText, weekText] = key.split('-W')
  const year = Number(yearText)
  const week = Number(weekText)
  if (week > 1) return `${year}-W${String(week - 1).padStart(2, '0')}`
  // Last week of the previous year: 28 December always falls in it.
  return weekKey(new Date(year - 1, 11, 28, 12).getTime())
}

/** Live streak: it counts if the last perfect trip was this week or the previous one; otherwise it was lost. */
export function activeStreak(meta: Gamification, now: number): number {
  if (!meta.lastPerfectWeek) return 0
  const week = weekKey(now)
  return meta.lastPerfectWeek === week || meta.lastPerfectWeek === previousWeek(week)
    ? meta.streak
    : 0
}

export function evaluateTrip(meta: Gamification, facts: TripFacts): Evaluation {
  const counters = {
    trips: meta.counters.trips + 1,
    purchased: meta.counters.purchased + facts.purchased,
    noForgetting: meta.counters.noForgetting + (facts.forgotten === 0 ? 1 : 0),
  }

  // Racha semanal.
  let { streak, bestStreak, lastPerfectWeek } = meta
  let streakGrew = false
  if (isPerfect(facts.score, facts.forgotten, facts.backtracks)) {
    const week = weekKey(facts.endedAt)
    if (lastPerfectWeek !== week) {
      streak = lastPerfectWeek === previousWeek(week) ? streak + 1 : 1
      streakGrew = true
    }
    lastPerfectWeek = week
    bestStreak = Math.max(bestStreak, streak)
  }

  // Records: best score and fastest trip (by pace, and only with 5 products or more).
  const records = { ...meta.records }
  const newRecords: Evaluation['newRecords'] = []
  if (facts.score > (records.bestScore ?? 0)) {
    records.bestScore = facts.score
    newRecords.push('score')
  }
  if (facts.durationMs !== null && facts.durationMs > 0 && facts.purchased >= 5) {
    const pace = facts.durationMs / facts.purchased
    const best =
      records.fastestMs !== undefined && records.fastestItems
        ? records.fastestMs / records.fastestItems
        : Infinity
    if (pace < best) {
      records.fastestMs = facts.durationMs
      records.fastestItems = facts.purchased
      newRecords.push('fastest')
    }
  }

  // Logros.
  const earned: Record<string, boolean> = {
    'primera-compra': counters.trips >= 1,
    'sin-olvidos-5': counters.noForgetting >= 5,
    'ruta-perfecta': facts.backtracks === 0 && facts.distinctSections >= 3 && facts.purchased >= 5,
    presupuesto: facts.budgetMet === true,
    'congelados-al-final': facts.frozenLast,
    'cien-tachados': counters.purchased >= 100,
    'compra-en-equipo': facts.participants >= 2,
  }
  const unlocked = { ...meta.unlocked }
  const newlyUnlocked: string[] = []
  for (const a of ACHIEVEMENTS) {
    if (earned[a.id] && unlocked[a.id] === undefined) {
      unlocked[a.id] = facts.endedAt
      newlyUnlocked.push(a.id)
    }
  }

  return {
    next: { streak, bestStreak, lastPerfectWeek, records, counters, unlocked },
    newlyUnlocked,
    newRecords,
    streakGrew,
  }
}
