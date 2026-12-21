import {
  ArrowDown,
  ArrowUp,
  Ban,
  Check,
  ChevronLeft,
  ListChecks,
  Plus,
  SkipForward,
  Target,
  Undo2,
  Users,
} from 'lucide-react'
import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSonner } from 'sonner'
import { assignSections } from '../api/presence'
import { AddItemField } from '../components/AddItemField'
import { AssignPanel } from '../components/AssignPanel'
import { BudgetBar } from '../components/BudgetBar'
import { ConfettiBurst } from '../components/ConfettiBurst'
import { MINOR, PRIMARY } from '../components/buttons'
import { FlapBoard } from '../components/flap/FlapBoard'
import { itemAmount, itemLabel, itemSpeech } from '../components/itemText'
import { PriceField } from '../components/PriceField'
import { Avatar } from '../components/Avatar'
import { QtyStepper } from '../components/QtyStepper'
import { MissingList, QueueList } from '../components/QueueList'
import { RollingText } from '../components/RollingText'
import { SectionStrip } from '../components/SectionStrip'
import { TripClock } from '../components/TripClock'
import { ShopList } from '../components/ShopList'
import {
  dismissUndoToast,
  showUndoToast,
  UNDO_TOAST_ID,
  type UndoStatus,
} from '../components/undoToast'
import { getSection, type SectionId } from '../data/sections'
import { inAssignment } from '../domain/assignment'
import { crossedLevel } from '../domain/budget'
import { estimatePending, formatEstimate } from '../domain/estimate'
import { sortByRoute } from '../domain/ordering'
import {
  cartTotal,
  describePriceChange,
  formatPrice,
  formatPriceDiff,
  formatPriceInput,
  lineTotal,
  parsePrice,
  priceChange,
} from '../domain/pricing'
import { sectionProgress, tripProgress } from '../domain/progress'
import { currentTarget, pendingQueue, upcoming } from '../domain/queue'
import { parseList, type ParsedItem } from '../domain/parseList'
import type { Suggestion } from '../domain/suggest'
import type { Item } from '../domain/types'
import { buzz } from '../lib/haptics'
import { describePresence, isShopping } from '../domain/presence'
import { useNow } from '../lib/useNow'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useSwipe } from '../lib/useSwipe'
import { speak, stopSpeaking } from '../lib/speech'
import { tick } from '../lib/sound'
import { useWakeLock } from '../lib/useWakeLock'
import { useApp } from '../state/app'
import { usePrefs } from '../state/prefs'
import { useDemoSession, useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'
import { usePresenceWriter } from '../state/usePresence'
import { useLastTrip } from '../state/lastTrip'
import { useTripPlan } from '../state/tripPlan'

const NOTICE_MS = 2600

/**
 * Target mode. A departures board fixes ONE product; «Al carro» crosses it off and
 * the flaps turn to the next one in route order.
 */
export function ShopScreen({ demo = false }: { demo?: boolean }) {
  const navigate = useNavigate()
  // The onboarding sample list and the real trip use the same store with different data.
  const useSession = demo ? useDemoSession : useShopSession
  const items = useSession((s) => s.items)
  const order = useSession((s) => s.sectionOrder)
  const ranks = useSession((s) => s.ranks)
  const skipped = useSession((s) => s.skipped)
  const focusId = useSession((s) => s.focusId)
  const prices = useSession((s) => s.prices)
  const storeName = useSession((s) => s.storeName)
  const ready = useSession((s) => s.ready)
  const reduced = useReducedMotion()
  const voice = usePrefs((p) => p.voice)
  const keepAwake = usePrefs((p) => p.keepAwake)
  const zen = usePrefs((p) => p.zen)
  const lefty = usePrefs((p) => p.hand === 'left')
  const lastUndo = useSession((s) => s.undoStack.at(-1)?.label ?? null)
  // While the undo row is visible, the fixed button is hidden (without moving anything): a single «Deshacer» in view.
  const undoRowVisible = useSonner().toasts.some((t) => t.id === UNDO_TOAST_ID)

  // «¡Se me olvidaba!»: add in the middle of a trip (only with a household; the sample list does not write).
  const { suggestionsFor, add: addToList, canAdd: hasHousehold } = useAddItems(items)
  // It is not offered until the list arrives: it would appear on top and the queue would push it down while loading.
  const canAdd = !demo && hasHousehold && ready
  const [view, setView] = useState<'target' | 'list' | 'assign'>('target')
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [lastAdded, setLastAdded] = useState<string | null>(null)
  const suggestions = useMemo(() => suggestionsFor(query), [suggestionsFor, query])

  /**
   * Adds to the list. With an active split, what I add in a section that is not mine becomes
   * mine (otherwise it would vanish from my queue as soon as I typed it).
   */
  function addAndKeep(parsed: ParsedItem[]) {
    const plan = addToList(parsed)
    const mineNow = useSession.getState().assigned
    if (demo || !plan || !hid || !myUid || mineNow.length === 0) return
    const extra = [...new Set(plan.creates.map((c) => c.sectionId))].filter(
      (id) => !mineNow.includes(id),
    )
    if (extra.length > 0) assignSections(hid, myUid, [...mineNow, ...extra])
  }
  function addText(text: string) {
    const parsed = parseList(text)
    if (parsed.length === 0) return
    addAndKeep(parsed)
    setLastAdded(parsed.map((p) => p.name).join(', '))
    setQuery('')
  }
  function addSuggestion(s: Suggestion) {
    addAndKeep([{ name: s.name, qty: null, unit: null }])
    setLastAdded(s.name)
    setQuery('')
  }

  const route = useMemo(() => sortByRoute(items, order, ranks), [items, order, ranks])
  const assigned = useSession((s) => s.assigned)
  const fresh = useSession((s) => s.fresh)
  const myUid = useApp((s) => s.uid)
  const hid = useApp((s) => s.householdId)
  const members = useApp((s) => s.members)
  const sessions = useApp((s) => s.sessions)
  const now = useNow()
  // With a split, my queue is only my sections; the rest stays on the list for whoever has it.
  const mine = useMemo(() => inAssignment(route, assigned), [route, assigned])
  const queue = useMemo(() => pendingQueue(mine, skipped), [mine, skipped])
  const othersPending =
    assigned.length > 0 ? route.filter((it) => it.status === 'pending').length - queue.length : 0
  const target = currentTarget(queue, focusId)
  const [next, ...later] = upcoming(queue, target, 4)
  const progress = tripProgress(items)
  const scope = tripProgress(mine)
  const sections = sectionProgress(items, order, target?.sectionId ?? null)
  const total = cartTotal(items)
  // Budget and timer belong to the real trip: the sample list does not use them.
  const budgetCents = useTripPlan((p) => (demo ? null : p.budgetCents))
  const startedAt = useTripPlan((p) => (demo ? null : p.startedAt))
  const left = estimatePending(items, prices)
  useEffect(() => {
    if (!demo && ready && items.length > 0) useTripPlan.getState().begin()
  }, [demo, ready, items.length])

  // Notice when crossing 80 % or 100 % of the budget (not when loading a trip already started).
  const [spent, setSpent] = useState<{
    total: number
    armed: boolean
    level: 'warn' | 'full' | null
  }>({ total, armed: false, level: null })
  if (spent.total !== total || spent.armed !== ready) {
    setSpent({
      total,
      armed: ready,
      level: spent.armed && ready ? crossedLevel(spent.total, total, budgetCents) : null,
    })
  }
  const budgetLevel = spent.level
  useEffect(() => {
    if (!budgetLevel) return
    const t = setTimeout(() => setSpent((s) => ({ ...s, level: null })), NOTICE_MS)
    return () => clearTimeout(t)
  }, [budgetLevel])

  // Target price: a local draft that resets when the target changes.
  const remembered = target ? prices[target.normName] : undefined
  const initialPrice = remembered != null ? formatPriceInput(remembered) : ''
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null)
  const priceText = target && draft?.id === target.id ? draft.text : initialPrice
  const priceCents = priceText.trim() ? parsePrice(priceText) : null
  const priceInvalid = priceText.trim() !== '' && priceCents == null
  const change = target ? priceChange(remembered, priceCents) : null
  // Partial quantities: how many of the requested ones go into the cart (all of them by default).
  const wanted = target?.qty ?? 1
  const [unitsDraft, setUnitsDraft] = useState<{ id: string; units: number } | null>(null)
  const units =
    target && unitsDraft?.id === target.id
      ? Math.min(Math.max(unitsDraft.units, 1), wanted)
      : wanted
  const line =
    target && priceCents != null && units > 1 ? formatPrice(lineTotal(priceCents, units)) : null

  // Section change notice ("Ahora: Congelados · 2 productos").
  const sectionId = target?.sectionId ?? null
  const [notice, setNotice] = useState<{ sectionId: SectionId | null; show: boolean }>({
    sectionId,
    show: false,
  })
  if (notice.sectionId !== sectionId) {
    setNotice({ sectionId, show: sectionId !== null && notice.sectionId !== null })
  }
  useEffect(() => {
    if (!notice.show) return
    const t = setTimeout(() => setNotice((n) => ({ ...n, show: false })), NOTICE_MS)
    return () => clearTimeout(t)
  }, [notice.show, notice.sectionId])

  // Section completed: announced on the section line, only when it is completed during the trip.
  const doneSections = sections.filter((s) => s.resolved === s.total).map((s) => s.sectionId)
  const [celebration, setCelebration] = useState<{
    done: readonly SectionId[] | null
    shown: SectionId | null
  }>({ done: null, shown: null })
  if (ready) {
    if (celebration.done === null) {
      setCelebration({ done: doneSections, shown: null })
    } else if (celebration.done.join() !== doneSections.join()) {
      const fresh = doneSections.filter((id) => !celebration.done?.includes(id))
      setCelebration({ done: doneSections, shown: fresh.at(-1) ?? null })
    }
  }
  // Zen mode: no «sección completada» and no confetti.
  const celebrated = zen ? null : celebration.shown
  useEffect(() => {
    if (!celebrated) return
    const t = setTimeout(() => setCelebration((c) => ({ ...c, shown: null })), NOTICE_MS)
    return () => clearTimeout(t)
  }, [celebrated])

  const inSection = target ? items.filter((it) => it.sectionId === target.sectionId) : []
  const sectionPending = inSection.filter((it) => it.status === 'pending').length
  const sectionPos = inSection.length - sectionPending + 1

  useWakeLock(keepAwake)

  // Voice: reads the target when it changes (with the section if it just changed), not on every repaint.
  const readTarget = useEffectEvent(() => {
    if (!target) return
    const section = notice.show ? `Ahora: ${getSection(target.sectionId).name}. ` : ''
    speak(`${section}Ve a por: ${itemSpeech(target)}`)
  })
  const targetId = target?.id ?? null
  useEffect(() => {
    if (!voice || !targetId) return
    readTarget()
    return stopSpeaking
  }, [voice, targetId])

  function act(status: UndoStatus, item: Item, run: () => void, label = item.name) {
    run()
    const prefs = usePrefs.getState()
    if (prefs.vibration) buzz()
    if (prefs.sound && !prefs.zen && status === 'cart') tick()
    showUndoToast({
      status,
      name: label,
      onUndo: () => useSession.getState().undo(),
    })
  }

  function handleCart() {
    if (!target) return
    const partial = units < wanted
    act(
      'cart',
      target,
      () => useSession.getState().putInCart(target.id, priceCents, units),
      partial ? `${target.name} (${units} de ${wanted})` : target.name,
    )
  }

  function handleSkip() {
    if (!target) return
    act('later', target, () => useSession.getState().skip(target.id))
  }

  function handleMissing() {
    if (!target) return
    act('missing', target, () => useSession.getState().markMissing(target.id))
  }

  const {
    ref: swipeRef,
    underlayRef: swipeUnderlayRef,
    props: swipeProps,
  } = useSwipe<HTMLElement, HTMLDivElement>({
    enabled: target !== null,
    reduced,
    // Left-handed: the gesture is mirrored (the left thumb swipes inwards, to the right).
    onRight: lefty ? handleSkip : handleCart,
    onLeft: lefty ? handleCart : handleSkip,
  })

  function toggleItem(item: Item) {
    if (item.status === 'pending') {
      act('cart', item, () =>
        useSession.getState().putInCart(item.id, prices[item.normName] ?? null),
      )
    } else {
      act('reopened', item, () => useSession.getState().reopen(item.id))
    }
  }

  function markItemMissing(item: Item) {
    act('missing', item, () => useSession.getState().markMissing(item.id))
  }

  function handleUndo() {
    useSession.getState().undo()
    dismissUndoToast()
  }

  function handleFinish() {
    dismissUndoToast()
    useLastTrip.getState().show(null)
    useSession.getState().finish()
    // With a real trip, the summary; the sample list and empty trips go back to the list.
    navigate(!demo && useLastTrip.getState().report ? '/resumen' : '/')
  }

  const empty = items.length === 0
  const done = !empty && !target

  // Presence: tells the household where I am (only on the real trip and with products in my stretch).
  usePresenceWriter(!demo && ready && mine.length > 0, {
    sectionId: target?.sectionId ?? null,
    done: scope.inCart + scope.missing,
    total: scope.total,
  })
  const shoppers = sessions
    .filter((s) => s.uid !== myUid && isShopping(s, now))
    .map((s) => ({ session: s, member: members.find((m) => m.uid === s.uid) }))

  // Discreet confetti, only when reaching «todo listo» during the trip (not when opening one already finished).
  const [finishing, setFinishing] = useState({ done, ready, burst: false })
  if (finishing.done !== done || finishing.ready !== ready) {
    setFinishing({ done, ready, burst: done && !finishing.done && finishing.ready && ready })
  }
  const burst = finishing.burst && !zen
  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setFinishing((f) => ({ ...f, burst: false })), 1500)
    return () => clearTimeout(t)
  }, [burst])
  const boardText = target
    ? target.name
    : done
      ? othersPending > 0
        ? 'Tu parte lista'
        : 'Todo listo'
      : 'Lista vacía'
  const missingItems = route.filter((it) => it.status === 'missing')

  const arrivals = Object.entries(fresh)
    .map(([id, by]) => {
      const item = items.find((it) => it.id === id)
      const who = members.find((m) => m.uid === by)?.displayName
      return item && who ? `${who} ha añadido ${item.name}` : null
    })
    .filter(Boolean)
  const arrivalText = arrivals.length > 0 ? `${arrivals.slice(-2).join('. ')}. ` : ''

  const announcement = target
    ? `${arrivalText}${budgetLevel === 'full' ? 'Has llegado al presupuesto. ' : budgetLevel === 'warn' ? 'Has gastado el 80 % del presupuesto. ' : ''}${celebrated ? `${getSection(celebrated).name} completada. ` : ''}${notice.show ? `Ahora: ${getSection(target.sectionId).name}. ` : ''}Ve a por: ${itemSpeech(target)}`
    : done
      ? `Compra completa. Total: ${formatPrice(total)}`
      : ''

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <h1 className="sr-only">Modo Objetivo</h1>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {/* Header: store, progress and total */}
      <header className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 items-center">
          <Link
            to="/"
            aria-label="Volver a la lista"
            className="-ml-3.5 grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150 ease-out active:bg-concourse-2"
          >
            <ChevronLeft aria-hidden className="size-7" strokeWidth={2.5} />
          </Link>
          <div className="min-w-0">
            <p className="text-[22px] leading-tight font-extrabold tabular-nums">
              {progress.inCart + progress.missing} de {progress.total}
              <span className="sr-only"> productos resueltos</span>
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-ink-2">
              {storeName}
              {startedAt !== null && (
                <>
                  {' · '}
                  <TripClock
                    startedAt={startedAt}
                    resolved={progress.inCart + progress.missing}
                    pending={progress.pending}
                  />
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-end gap-1">
          <button
            type="button"
            onClick={() => setView(view === 'list' ? 'target' : 'list')}
            aria-label={view === 'list' ? 'Volver al Modo Objetivo' : 'Ver la lista completa'}
            className="grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150 ease-out active:bg-concourse-2"
          >
            {view !== 'list' ? (
              <ListChecks aria-hidden className="size-6" strokeWidth={2.5} />
            ) : (
              <Target aria-hidden className="size-6" strokeWidth={2.5} />
            )}
          </button>
          <div className="text-right">
            <p className="font-flap text-[34px] leading-none tracking-[0.01em]">
              <span className="sr-only">Total en el carro: {formatPrice(total)}</span>
              <span aria-hidden="true">
                <RollingText value={formatPrice(total)} />
              </span>
            </p>
            <p aria-hidden="true" className="mt-0.5 text-xs font-semibold text-ink-2">
              en el carro
            </p>
          </div>
        </div>
      </header>

      {/* Section map */}
      <div className="mt-2.5">
        <SectionStrip sections={sections} />
        <p className="mt-1 h-[18px] truncate text-[13px] font-semibold text-ink-2">
          {celebrated && (
            <span
              key={celebrated}
              className="pop inline-flex items-center gap-1 font-extrabold text-ink"
            >
              <Check aria-hidden className="size-4 text-cart-ink" strokeWidth={3.5} />
              {getSection(celebrated).short} completada
              {target && notice.show && <> · Ahora: {getSection(target.sectionId).short}</>}
            </span>
          )}
          {!celebrated &&
            target &&
            (notice.show ? (
              <span className="font-extrabold text-ink">
                <span className="rounded-[4px] bg-signal px-1 text-on-signal">Ahora</span>{' '}
                {getSection(target.sectionId).name} · {sectionPending}{' '}
                {sectionPending === 1 ? 'producto' : 'productos'}
              </span>
            ) : (
              <>
                {getSection(target.sectionId).name} · {sectionPos} de {inSection.length}
              </>
            ))}
          {!celebrated && done && 'Todas las secciones hechas'}
        </p>
      </div>

      {/* Money: the budget bar, or what is left to spend according to the latest prices. */}
      <div className="mt-1 flex min-h-[22px] items-center">
        {budgetCents != null ? (
          <div className="w-full">
            <BudgetBar spentCents={total} budgetCents={budgetCents} />
          </div>
        ) : left.priced > 0 ? (
          <p className="text-[13px] font-semibold text-ink-2 tabular-nums">
            Te faltan <b className="font-extrabold text-ink">{formatEstimate(left.cents)}</b>
            {left.unpriced > 0 && <> · {left.unpriced} sin precio</>}
          </p>
        ) : null}
      </div>

      {view === 'assign' ? (
        <AssignPanel
          items={items}
          order={order}
          shoppers={[
            {
              uid: myUid ?? '',
              name: members.find((m) => m.uid === myUid)?.displayName ?? 'Tú',
              color: members.find((m) => m.uid === myUid)?.color ?? '#475569',
              assigned,
            },
            ...shoppers.map(({ session, member }) => ({
              uid: session.uid,
              name: member?.displayName ?? 'Alguien',
              color: member?.color ?? '#475569',
              assigned: session.assignedSections,
            })),
          ]}
          onApply={(assignments) => {
            if (hid)
              for (const [uid, sections] of Object.entries(assignments))
                assignSections(hid, uid, sections)
            setView('target')
          }}
          onClear={() => {
            if (hid) {
              assignSections(hid, myUid ?? '', [])
              for (const { session } of shoppers) assignSections(hid, session.uid, [])
            }
            setView('target')
          }}
          onClose={() => setView('target')}
        />
      ) : view === 'list' ? (
        <ShopList
          items={route}
          order={order}
          ranks={ranks}
          onToggle={toggleItem}
          onMissing={markItemMissing}
        />
      ) : (
        <>
          {/* Target board */}
          <div className="relative mt-2.5">
            {/* What is revealed when swiping. Right-handed: «Al carro» on the right and «Saltar» on the left; left-handed, the other way round. */}
            <div
              ref={swipeUnderlayRef}
              aria-hidden="true"
              className="group absolute inset-0 flex items-center justify-between rounded-[22px] bg-concourse-2 px-6 text-[20px] font-extrabold opacity-0"
            >
              <span className="flex items-center gap-2 group-data-[side=left]:invisible">
                {lefty ? (
                  <>
                    <SkipForward className="size-6" strokeWidth={3} />
                    Saltar
                  </>
                ) : (
                  <>
                    <Check className="size-6" strokeWidth={3} />
                    Al carro
                  </>
                )}
              </span>
              <span className="flex items-center gap-2 group-data-[side=right]:invisible">
                {lefty ? (
                  <>
                    Al carro
                    <Check className="size-6" strokeWidth={3} />
                  </>
                ) : (
                  <>
                    Saltar
                    <SkipForward className="size-6" strokeWidth={3} />
                  </>
                )}
              </span>
            </div>
            <section
              ref={swipeRef}
              {...swipeProps}
              aria-labelledby="objetivo"
              className="relative rounded-[22px] bg-board px-4 pt-4 pb-[18px] text-flap-ink select-none"
            >
              {burst && <ConfettiBurst />}
              <h2 id="objetivo" className="sr-only">
                {target ? `Objetivo: ${target.name}` : boardText}
              </h2>
              <FlapBoard text={boardText} className="h-[124px]" />

              <div className="mt-3.5 flex h-8 items-center justify-between gap-3">
                <p className="min-w-0 truncate text-[20px] font-extrabold">
                  {target ? (
                    <>
                      {fresh[target.id] && (
                        <span className="pop mr-2 inline-block rounded-[4px] bg-flap-ink px-1.5 py-0.5 text-xs font-extrabold tracking-[0.08em] text-board uppercase">
                          Nuevo · de{' '}
                          {members.find((m) => m.uid === fresh[target.id])?.displayName ??
                            'alguien'}
                        </span>
                      )}
                      {itemAmount(target)}
                      {target.note && (
                        <span className="font-semibold text-board-ink-2">
                          {itemAmount(target) ? ' · ' : ''}
                          {target.note}
                        </span>
                      )}
                    </>
                  ) : done ? (
                    `${progress.inCart} en el carro${progress.missing ? ` · ${progress.missing} no había` : ''}`
                  ) : (
                    <span className="font-semibold text-board-ink-2">
                      Añade productos para empezar
                    </span>
                  )}
                </p>
                {target && (
                  <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-flap-ink py-1 pr-2 pl-1.5 text-xs font-extrabold tracking-[0.1em] text-board uppercase">
                    <span className="rounded-[3px] bg-board px-1 text-flap-ink tabular-nums">
                      {String(
                        sections.find((s) => s.sectionId === target.sectionId)?.code ?? 0,
                      ).padStart(2, '0')}
                    </span>
                    {getSection(target.sectionId).short}
                  </span>
                )}
              </div>

              {target && wanted > 1 && (
                <div className="mt-3.5">
                  <QtyStepper
                    value={units}
                    max={wanted}
                    onChange={(next) => setUnitsDraft({ id: target.id, units: next })}
                  />
                </div>
              )}

              <div className="mt-3.5">
                {target ? (
                  <PriceField
                    value={priceText}
                    onChange={(text) => setDraft({ id: target.id, text })}
                    hint={
                      remembered != null && priceText === initialPrice
                        ? 'último precio'
                        : priceText.trim()
                          ? ''
                          : 'opcional'
                    }
                    invalid={priceInvalid}
                    lineTotal={line}
                  />
                ) : (
                  <div className="flex h-14 items-center justify-between rounded-xl border-[1.5px] border-board-rule px-3.5">
                    <span className="text-[15px] font-semibold text-board-ink-2">
                      {done ? 'Total' : 'Sin productos'}
                    </span>
                    <span className="font-flap text-[32px] leading-none text-board-signal tabular-nums">
                      {formatPrice(total)}
                    </span>
                  </div>
                )}
                {/* Always takes its line: the price rise or drop notice pushes nothing when it appears. */}
                <p className="mt-1.5 flex h-5 items-center text-[14px] font-extrabold">
                  {change && (
                    <span className={change.direction === 'up' ? 'text-board-error' : 'text-cart'}>
                      <span className="sr-only">{describePriceChange(change)}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center gap-1 tabular-nums"
                      >
                        {change.direction === 'up' ? (
                          <ArrowUp className="size-4" strokeWidth={3} />
                        ) : (
                          <ArrowDown className="size-4" strokeWidth={3} />
                        )}
                        {formatPriceDiff(change.diffCents)} desde la última vez
                      </span>
                    </span>
                  )}
                </p>
              </div>
            </section>
          </div>

          {/* Next and queue */}
          <p className="mt-2.5 min-h-6 truncate text-[16px] font-semibold text-ink-2">
            {target ? (
              next ? (
                <>
                  Siguiente: <b className="font-extrabold text-ink">{itemLabel(next)}</b>
                </>
              ) : (
                'Es el último'
              )
            ) : done && missingItems.length > 0 ? (
              <>
                Se queda en la lista para la próxima:{' '}
                <b className="font-extrabold text-ink">{missingItems.length}</b>
              </>
            ) : done && othersPending > 0 ? (
              <>
                Tu parte está hecha · quedan{' '}
                <b className="font-extrabold text-ink">{othersPending}</b> de otros
              </>
            ) : done ? (
              'No se te ha olvidado nada'
            ) : null}
          </p>
          <div className="mt-1.5 mb-[57px] min-h-[174px] flex-1">
            {adding ? (
              <div>
                <AddItemField
                  value={query}
                  onChange={setQuery}
                  onSubmit={addText}
                  suggestions={suggestions}
                  onPick={addSuggestion}
                  onPasteLines={addText}
                />
                <p role="status" className="mt-2 min-h-[22px] text-[15px] font-semibold text-ink-2">
                  {lastAdded && !query.trim() && (
                    <>
                      Añadido: <b className="font-extrabold text-ink">{lastAdded}</b>
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false)
                    setQuery('')
                    setLastAdded(null)
                  }}
                  className={`${MINOR} mt-1 w-full`}
                >
                  Listo
                </button>
              </div>
            ) : (
              <>
                {done ? (
                  <MissingList items={missingItems} />
                ) : (
                  <QueueList
                    items={later}
                    skipped={skipped}
                    fresh={fresh}
                    onPick={(id) => useSession.getState().focus(id)}
                  />
                )}
                {canAdd && (
                  <button
                    type="button"
                    onClick={() => setAdding(true)}
                    className="mt-1 flex h-14 w-full items-center gap-2.5 rounded-lg text-[16px] font-extrabold transition-colors duration-150 ease-out active:bg-concourse-2"
                  >
                    <Plus aria-hidden className="size-5" strokeWidth={3} />
                    ¿Se te olvidaba algo? Añadir
                  </button>
                )}
                {!demo && (shoppers.length > 0 || assigned.length > 0) && (
                  <div className="mt-2 border-t-[1.5px] border-rule pt-2">
                    {shoppers.map(({ session, member }) => (
                      <p
                        key={session.uid}
                        className="flex min-h-8 items-center gap-2 text-[15px] font-semibold text-ink-2"
                      >
                        <Avatar
                          name={member?.displayName ?? 'Alguien'}
                          color={member?.color ?? '#475569'}
                          size={24}
                        />
                        <span className="truncate">
                          {describePresence(member?.displayName ?? 'Alguien', session)}
                        </span>
                      </p>
                    ))}
                    {assigned.length > 0 && (
                      <p className="min-h-8 text-[15px] font-semibold text-ink-2">
                        Tu tramo:{' '}
                        <b className="font-extrabold text-ink">
                          {assigned
                            .filter((id) => items.some((it) => it.sectionId === id))
                            .map((id) => getSection(id).short)
                            .join(' · ')}
                        </b>
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setView('assign')}
                      className={`${MINOR} mt-1 w-full`}
                    >
                      <Users aria-hidden className="size-5" strokeWidth={2.5} />
                      {assigned.length > 0 ? 'Cambiar el reparto' : 'Repartir la compra'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Thumb zone: fixed at the bottom; «Al carro» never leaves the screen even if it is short */}
      <div
        className={`sticky bottom-0 -mx-4 bg-concourse px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] ${view === 'assign' ? 'hidden' : ''}`}
      >
        {view === 'list' ? (
          <>
            <div className="mb-3 flex">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!lastUndo}
                className={`${MINOR} ${undoRowVisible ? 'invisible' : ''}`}
              >
                <Undo2 aria-hidden className="size-5" strokeWidth={2.5} />
                Deshacer
              </button>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              disabled={progress.inCart + progress.missing === 0}
              className={PRIMARY}
            >
              Terminar compra
            </button>
          </>
        ) : (
          <>
            <div
              className={`mb-3 flex items-center justify-between gap-3 ${lefty ? 'flex-row-reverse' : ''}`}
            >
              {target ? (
                <>
                  <button
                    type="button"
                    onClick={handleSkip}
                    className={`${MINOR} min-w-0! flex-1 gap-1.5! px-2! whitespace-nowrap`}
                  >
                    <SkipForward aria-hidden className="size-5" strokeWidth={2.5} />
                    Saltar
                  </button>
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!lastUndo}
                    aria-label={lastUndo ? `Deshacer: ${lastUndo}` : 'Deshacer'}
                    className={`press grid size-14 shrink-0 place-items-center rounded-xl border-[1.5px] border-outline disabled:opacity-40 ${undoRowVisible ? 'invisible' : ''}`}
                  >
                    <Undo2 aria-hidden className="size-6" strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    onClick={handleMissing}
                    className={`${MINOR} min-w-0! flex-1 gap-1.5! px-2! whitespace-nowrap`}
                  >
                    <Ban aria-hidden className="size-5 text-missing-ink" strokeWidth={2.5} />
                    No hay
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleUndo}
                  aria-label={lastUndo ? `Deshacer: ${lastUndo}` : 'Deshacer'}
                  className={`${MINOR} ${!lastUndo || undoRowVisible ? 'invisible' : ''}`}
                >
                  <Undo2 aria-hidden className="size-5" strokeWidth={2.5} />
                  Deshacer
                </button>
              )}
            </div>

            {target ? (
              <button type="button" onClick={handleCart} className={PRIMARY}>
                Al carro
                <Check aria-hidden className="size-7" strokeWidth={3} />
              </button>
            ) : done ? (
              <button type="button" onClick={handleFinish} className={PRIMARY}>
                Terminar compra
              </button>
            ) : (
              <Link to="/" className={PRIMARY}>
                Ir a la lista
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  )
}
