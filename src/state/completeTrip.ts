/**
 * Terminar la compra: junta lo que sabe cada almacén (tienda activa, presupuesto, cronómetro,
 * precios previos, historial), puntúa la compra, actualiza el progreso de juego, guarda todo con
 * `api/catalog` y deja listo el resumen para enseñarlo. Es la única pieza que conoce a la vez la
 * sesión, el hogar y las preferencias.
 */
import { finishTrip } from '../api/catalog'
import { endPresence } from '../api/presence'
import { EMPTY_GAMIFICATION, evaluateTrip, type TripFacts } from '../domain/achievements'
import { isBurst, learnRanks } from '../domain/learning'
import { buildReport } from '../domain/report'
import { countBacktracks, scoreTrip, usualPace, type PastTrip } from '../domain/scoring'
import { DEFAULT_STORE_ID } from '../domain/stores'
import { summarizeTrip } from '../domain/trip'
import type { Item } from '../domain/types'
import { useApp } from './app'
import { useLastTrip } from './lastTrip'
import { usePrefs } from './prefs'
import { useShopSession } from './shopSession'
import { useTripPlan } from './tripPlan'

export function completeTrip(hid: string, items: readonly Item[]): void {
  const { store, products, trips, gamification } = useApp.getState()
  const session = useShopSession.getState()
  const storeId = store?.id ?? DEFAULT_STORE_ID
  const plan = useTripPlan.getState()
  const zen = usePrefs.getState().zen
  const now = Date.now()
  const summary = summarizeTrip(items, now)

  // Nada que cerrar (otro miembro ya terminó la compra y los productos han desaparecido).
  if (summary.purchased.length === 0 && summary.notFound.length === 0) {
    useLastTrip.getState().show(null)
    plan.reset()
    return
  }

  const previousRanks: Record<string, number | undefined> = {}
  for (const p of products.values()) previousRanks[p.normName] = p.rank[storeId]
  const steps = summary.sequence.map((s) => ({ normName: s.normName, at: s.at }))
  const ranks = learnRanks(steps, previousRanks)

  // Lo que se dejó sin resolver, dentro de lo que me tocaba (con reparto, lo de otros no es mío).
  const mine = (it: Item) =>
    session.assigned.length === 0 || session.assigned.includes(it.sectionId)
  const forgottenItems = items.filter((it) => it.status === 'pending' && mine(it))
  const backtracks = countBacktracks(summary.purchased.map((it) => it.sectionId))

  const base = {
    summary,
    storeName: store?.name ?? session.storeName,
    lastPrices: session.prices,
    budgetCents: plan.budgetCents,
    startedAt: plan.startedAt,
  }
  const draft = buildReport(base)

  let report = draft
  let score: { score: number; backtracks: number; forgotten: number } | null = null
  let nextMeta = null
  if (!zen) {
    const past: PastTrip[] = trips
      .filter((t) => t.endedAt !== null && t.startedAt > 0)
      .map((t) => ({
        startedAt: t.startedAt,
        endedAt: t.endedAt!,
        steps: t.sequence,
        missing: t.missing.length,
      }))
    const resolved = summary.purchased.length + summary.notFound.length
    const breakdown = scoreTrip({
      total: resolved + forgottenItems.length,
      forgotten: forgottenItems.length,
      backtracks,
      durationMs: draft.durationMs,
      resolved,
      usualMsPerItem: usualPace(past),
      burst: isBurst(steps),
      totalCents: summary.totalCents,
      budgetCents: plan.budgetCents,
    })
    score = { score: breakdown.score, backtracks, forgotten: forgottenItems.length }

    const last = summary.purchased.at(-1)
    const sections = new Set(summary.purchased.map((it) => it.sectionId))
    const facts: TripFacts = {
      endedAt: now,
      score: breakdown.score,
      forgotten: forgottenItems.length,
      backtracks,
      purchased: summary.purchased.length,
      durationMs: draft.durationMs,
      budgetMet: draft.budgetMet,
      frozenLast: last?.sectionId === 'congelados' && sections.size >= 2,
      distinctSections: sections.size,
      participants: summary.participants.length,
    }
    const evaluation = evaluateTrip(gamification ?? EMPTY_GAMIFICATION, facts)
    nextMeta = evaluation.next
    report = buildReport({
      ...base,
      forgotten: forgottenItems.map((it) => it.name),
      backtracks,
      score: breakdown,
      achievements: evaluation.newlyUnlocked,
      records: evaluation.newRecords,
      streak: evaluation.streakGrew ? evaluation.next.streak : null,
    })
  }

  finishTrip(hid, storeId, summary, products, {
    budgetCents: plan.budgetCents,
    ranks,
    score,
    gamification: nextMeta,
  })
  // La compra ha terminado: ya no estoy comprando y mi reparto de secciones se acaba con ella.
  const uid = useApp.getState().uid
  if (uid) endPresence(hid, uid)
  useLastTrip.getState().show(report)
  plan.reset()
}
