/**
 * Logros, rachas y récords. Se evalúan al terminar cada compra a partir de lo que ya se guardó del
 * hogar (`Gamification`) y de los hechos de esa compra (`TripFacts`); no hace falta releer el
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

/** Lo que se guarda del hogar en `meta/gamification`. */
export interface Gamification {
  /** Semanas seguidas con al menos una compra perfecta. */
  streak: number
  bestStreak: number
  /** Semana ISO («2026-W50») de la última compra perfecta. */
  lastPerfectWeek: string | null
  records: { bestScore?: number; fastestMs?: number; fastestItems?: number }
  counters: { trips: number; purchased: number; noForgetting: number }
  /** Logro → cuándo se desbloqueó (epoch ms). */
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
  /** Productos que entraron al carro. */
  purchased: number
  durationMs: number | null
  /** ¿Se cumplió el presupuesto? `null` si no había. */
  budgetMet: boolean | null
  /** ¿Lo último que entró al carro era de Congelados (habiendo pasado por otras secciones)? */
  frozenLast: boolean
  distinctSections: number
  participants: number
}

export interface Evaluation {
  next: Gamification
  newlyUnlocked: string[]
  newRecords: ('score' | 'fastest')[]
  /** La racha ha subido con esta compra. */
  streakGrew: boolean
}

/** Semana ISO 8601 en hora local: «2026-W50». La semana empieza en lunes. */
export function weekKey(ms: number): string {
  const d = new Date(ms)
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day) // el jueves decide el año ISO
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

/** La semana anterior a una clave ISO. */
export function previousWeek(key: string): string {
  const [yearText, weekText] = key.split('-W')
  const year = Number(yearText)
  const week = Number(weekText)
  if (week > 1) return `${year}-W${String(week - 1).padStart(2, '0')}`
  // Última semana del año anterior: el 28 de diciembre siempre cae en ella.
  return weekKey(new Date(year - 1, 11, 28, 12).getTime())
}

/** Racha viva: cuenta si la última compra perfecta fue esta semana o la anterior; si no, se perdió. */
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

  // Récords: mejor nota y compra más rápida (por ritmo, y solo con 5 productos o más).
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
