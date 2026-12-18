import { Ban, Check, ChevronLeft, ListChecks, Plus, SkipForward, Target, Undo2 } from 'lucide-react'
import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSonner } from 'sonner'
import { AddItemField } from '../components/AddItemField'
import { ConfettiBurst } from '../components/ConfettiBurst'
import { MINOR, PRIMARY } from '../components/buttons'
import { FlapBoard } from '../components/flap/FlapBoard'
import { itemAmount, itemLabel, itemSpeech } from '../components/itemText'
import { PriceField } from '../components/PriceField'
import { MissingList, QueueList } from '../components/QueueList'
import { RollingText } from '../components/RollingText'
import { SectionStrip } from '../components/SectionStrip'
import { ShopList } from '../components/ShopList'
import {
  dismissUndoToast,
  showUndoToast,
  UNDO_TOAST_ID,
  type UndoStatus,
} from '../components/undoToast'
import { getSection, type SectionId } from '../data/sections'
import { sortByRoute } from '../domain/ordering'
import { cartTotal, formatPrice, formatPriceInput, lineTotal, parsePrice } from '../domain/pricing'
import { sectionProgress, tripProgress } from '../domain/progress'
import { currentTarget, pendingQueue, upcoming } from '../domain/queue'
import { parseList } from '../domain/parseList'
import type { Suggestion } from '../domain/suggest'
import type { Item } from '../domain/types'
import { buzz } from '../lib/haptics'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useSwipe } from '../lib/useSwipe'
import { speak, stopSpeaking } from '../lib/speech'
import { tick } from '../lib/sound'
import { useWakeLock } from '../lib/useWakeLock'
import { usePrefs } from '../state/prefs'
import { useDemoSession, useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'

const NOTICE_MS = 2600

/**
 * Modo Objetivo. Un panel de salidas fija UN producto; «Al carro» lo tacha y
 * las paletas giran hacia el siguiente en el orden del recorrido.
 */
export function ShopScreen({ demo = false }: { demo?: boolean }) {
  const navigate = useNavigate()
  // La lista de ejemplo del onboarding y la compra real usan el mismo almacén con datos distintos.
  const useSession = demo ? useDemoSession : useShopSession
  const items = useSession((s) => s.items)
  const order = useSession((s) => s.sectionOrder)
  const skipped = useSession((s) => s.skipped)
  const focusId = useSession((s) => s.focusId)
  const prices = useSession((s) => s.prices)
  const storeName = useSession((s) => s.storeName)
  const ready = useSession((s) => s.ready)
  const reduced = useReducedMotion()
  const voice = usePrefs((p) => p.voice)
  const keepAwake = usePrefs((p) => p.keepAwake)
  const lastUndo = useSession((s) => s.undoStack.at(-1)?.label ?? null)
  // Mientras se ve la fila de deshacer, el botón fijo se oculta (sin mover nada): un solo «Deshacer» a la vista.
  const undoRowVisible = useSonner().toasts.some((t) => t.id === UNDO_TOAST_ID)

  // «¡Se me olvidaba!»: añadir en plena compra (solo con hogar; la lista de ejemplo no escribe).
  const { suggestionsFor, add: addToList, canAdd: hasHousehold } = useAddItems(items)
  // Hasta que llega la lista no se ofrece: aparecería arriba y la cola lo empujaría hacia abajo al cargar.
  const canAdd = !demo && hasHousehold && ready
  const [view, setView] = useState<'target' | 'list'>('target')
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [lastAdded, setLastAdded] = useState<string | null>(null)
  const suggestions = useMemo(() => suggestionsFor(query), [suggestionsFor, query])

  function addText(text: string) {
    const parsed = parseList(text)
    if (parsed.length === 0) return
    addToList(parsed)
    setLastAdded(parsed.map((p) => p.name).join(', '))
    setQuery('')
  }
  function addSuggestion(s: Suggestion) {
    addToList([{ name: s.name, qty: null, unit: null }])
    setLastAdded(s.name)
    setQuery('')
  }

  const route = useMemo(() => sortByRoute(items, order), [items, order])
  const queue = useMemo(() => pendingQueue(route, skipped), [route, skipped])
  const target = currentTarget(queue, focusId)
  const [next, ...later] = upcoming(queue, target, 4)
  const progress = tripProgress(items)
  const sections = sectionProgress(items, order, target?.sectionId ?? null)
  const total = cartTotal(items)

  // Precio del objetivo: borrador local que se reinicia al cambiar de objetivo.
  const remembered = target ? prices[target.normName] : undefined
  const initialPrice = remembered != null ? formatPriceInput(remembered) : ''
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null)
  const priceText = target && draft?.id === target.id ? draft.text : initialPrice
  const priceCents = priceText.trim() ? parsePrice(priceText) : null
  const priceInvalid = priceText.trim() !== '' && priceCents == null
  const line =
    target && priceCents != null && target.qty && target.qty > 1
      ? formatPrice(lineTotal(priceCents, target.qty))
      : null

  // Aviso de cambio de sección ("Ahora: Congelados · 2 productos").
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

  // Sección completada: se avisa en la línea de la sección, solo cuando se completa durante la compra.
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
  const celebrated = celebration.shown
  useEffect(() => {
    if (!celebrated) return
    const t = setTimeout(() => setCelebration((c) => ({ ...c, shown: null })), NOTICE_MS)
    return () => clearTimeout(t)
  }, [celebrated])

  const inSection = target ? items.filter((it) => it.sectionId === target.sectionId) : []
  const sectionPending = inSection.filter((it) => it.status === 'pending').length
  const sectionPos = inSection.length - sectionPending + 1

  useWakeLock(keepAwake)

  // Voz: lee el objetivo cuando cambia (con la sección si acaba de cambiar), no cada vez que se repinta.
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

  function act(status: UndoStatus, item: Item, run: () => void) {
    run()
    const prefs = usePrefs.getState()
    if (prefs.vibration) buzz()
    if (prefs.sound && status === 'cart') tick()
    showUndoToast({
      status,
      name: item.name,
      onUndo: () => useSession.getState().undo(),
    })
  }

  function handleCart() {
    if (!target) return
    act('cart', target, () => useSession.getState().putInCart(target.id, priceCents))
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
    onRight: handleCart,
    onLeft: handleSkip,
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
    useSession.getState().finish()
    navigate('/')
  }

  const empty = items.length === 0
  const done = !empty && !target

  // Confeti discreto, solo al pasar a «todo listo» durante la compra (no al abrir una ya terminada).
  const [finishing, setFinishing] = useState({ done, ready, burst: false })
  if (finishing.done !== done || finishing.ready !== ready) {
    setFinishing({ done, ready, burst: done && !finishing.done && finishing.ready && ready })
  }
  const burst = finishing.burst
  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setFinishing((f) => ({ ...f, burst: false })), 1500)
    return () => clearTimeout(t)
  }, [burst])
  const boardText = target ? target.name : done ? 'Todo listo' : 'Lista vacía'
  const missingItems = route.filter((it) => it.status === 'missing')

  const announcement = target
    ? `${celebrated ? `${getSection(celebrated).name} completada. ` : ''}${notice.show ? `Ahora: ${getSection(target.sectionId).name}. ` : ''}Ve a por: ${itemSpeech(target)}`
    : done
      ? `Compra completa. Total: ${formatPrice(total)}`
      : ''

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <h1 className="sr-only">Modo Objetivo</h1>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {/* Cabecera: tienda, progreso y total */}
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
            <p className="mt-0.5 truncate text-xs font-semibold text-ink-2">{storeName}</p>
          </div>
        </div>
        <div className="flex items-end gap-1">
          <button
            type="button"
            onClick={() => setView(view === 'target' ? 'list' : 'target')}
            aria-label={view === 'target' ? 'Ver la lista completa' : 'Volver al Modo Objetivo'}
            className="grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150 ease-out active:bg-concourse-2"
          >
            {view === 'target' ? (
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

      {/* Mapa de secciones */}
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

      {view === 'list' ? (
        <ShopList items={route} order={order} onToggle={toggleItem} onMissing={markItemMissing} />
      ) : (
        <>
          {/* Panel del objetivo */}
          <div className="relative mt-2.5">
            {/* Lo que se descubre al deslizar: a la derecha, «Al carro»; a la izquierda, «Saltar». */}
            <div
              ref={swipeUnderlayRef}
              aria-hidden="true"
              className="group absolute inset-0 flex items-center justify-between rounded-[22px] bg-concourse-2 px-6 text-[20px] font-extrabold opacity-0"
            >
              <span className="flex items-center gap-2 group-data-[side=left]:invisible">
                <Check className="size-6" strokeWidth={3} />
                Al carro
              </span>
              <span className="flex items-center gap-2 group-data-[side=right]:invisible">
                Saltar
                <SkipForward className="size-6" strokeWidth={3} />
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
              </div>
            </section>
          </div>

          {/* Siguiente y cola */}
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
              </>
            )}
          </div>
        </>
      )}

      {/* Zona del pulgar: fija abajo; «Al carro» nunca sale de la pantalla aunque sea baja */}
      <div className="sticky bottom-0 -mx-4 bg-concourse px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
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
            <div className="mb-3 flex items-center justify-between gap-3">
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
                    className={`grid size-14 shrink-0 place-items-center rounded-xl border-[1.5px] border-outline transition-transform duration-120 ease-out active:scale-97 disabled:opacity-40 ${undoRowVisible ? 'invisible' : ''}`}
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
