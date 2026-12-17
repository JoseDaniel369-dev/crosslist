import { Ban, Check, ChevronLeft, SkipForward, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSonner } from 'sonner'
import { FlapBoard } from '../components/flap/FlapBoard'
import { itemAmount, itemLabel, itemSpeech } from '../components/itemText'
import { PriceField } from '../components/PriceField'
import { MissingList, QueueList } from '../components/QueueList'
import { RollingText } from '../components/RollingText'
import { SectionStrip } from '../components/SectionStrip'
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
import type { Item } from '../domain/types'
import { buzz } from '../lib/haptics'
import { useShopSession } from '../state/shopSession'

const NOTICE_MS = 2600

/** Botón secundario de la zona del pulgar (Saltar, No hay). */
const MINOR =
  'flex h-14 min-w-[124px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-outline px-5 text-[17px] font-extrabold transition-transform duration-120 ease-out active:scale-97 disabled:opacity-40'

/** Botón principal: amarillo de panel, a todo el ancho, 68 px. */
const PRIMARY =
  'flex h-[68px] w-full items-center justify-center gap-2.5 rounded-[18px] bg-signal text-[24px] font-extrabold text-on-signal transition-transform duration-120 ease-out active:scale-97'

/**
 * Modo Objetivo. Un panel de salidas fija UN producto; «Al carro» lo tacha y
 * las paletas giran hacia el siguiente en el orden del recorrido.
 */
export function ShopScreen() {
  const navigate = useNavigate()
  const items = useShopSession((s) => s.items)
  const order = useShopSession((s) => s.sectionOrder)
  const skipped = useShopSession((s) => s.skipped)
  const focusId = useShopSession((s) => s.focusId)
  const prices = useShopSession((s) => s.prices)
  const storeName = useShopSession((s) => s.storeName)
  const lastUndo = useShopSession((s) => s.undoStack.at(-1)?.label ?? null)
  // Mientras se ve la fila de deshacer, el botón fijo se oculta (sin mover nada): un solo «Deshacer» a la vista.
  const undoRowVisible = useSonner().toasts.some((t) => t.id === UNDO_TOAST_ID)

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

  const inSection = target ? items.filter((it) => it.sectionId === target.sectionId) : []
  const sectionPending = inSection.filter((it) => it.status === 'pending').length
  const sectionPos = inSection.length - sectionPending + 1

  function act(status: UndoStatus, item: Item, run: () => void) {
    run()
    buzz()
    showUndoToast({
      status,
      name: item.name,
      onUndo: () => useShopSession.getState().undo(),
    })
  }

  function handleCart() {
    if (!target) return
    act('cart', target, () => useShopSession.getState().putInCart(target.id, priceCents))
  }

  function handleSkip() {
    if (!target) return
    act('later', target, () => useShopSession.getState().skip(target.id))
  }

  function handleMissing() {
    if (!target) return
    act('missing', target, () => useShopSession.getState().markMissing(target.id))
  }

  function handleUndo() {
    useShopSession.getState().undo()
    dismissUndoToast()
  }

  function handleFinish() {
    dismissUndoToast()
    useShopSession.getState().restart()
    navigate('/')
  }

  const empty = items.length === 0
  const done = !empty && !target
  const boardText = target ? target.name : done ? 'Todo listo' : 'Lista vacía'
  const missingItems = route.filter((it) => it.status === 'missing')

  const announcement = target
    ? `${notice.show ? `Ahora: ${getSection(target.sectionId).name}. ` : ''}Ve a por: ${itemSpeech(target)}`
    : done
      ? `Compra completa. Total: ${formatPrice(total)}`
      : ''

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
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
      </header>

      {/* Mapa de secciones */}
      <div className="mt-2.5">
        <SectionStrip sections={sections} />
        <p className="mt-1 h-[18px] truncate text-[13px] font-semibold text-ink-2">
          {target &&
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
          {done && 'Todas las secciones hechas'}
        </p>
      </div>

      {/* Panel del objetivo */}
      <section
        aria-labelledby="objetivo"
        className="mt-2.5 rounded-[22px] bg-board px-4 pt-4 pb-[18px] text-flap-ink"
      >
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
              <span className="font-semibold text-board-ink-2">Añade productos para empezar</span>
            )}
          </p>
          {target && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-flap-ink py-1 pr-2 pl-1.5 text-xs font-extrabold tracking-[0.1em] text-board uppercase">
              <span className="rounded-[3px] bg-board px-1 text-flap-ink tabular-nums">
                {String(sections.find((s) => s.sectionId === target.sectionId)?.code ?? 0).padStart(
                  2,
                  '0',
                )}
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

      {/* Siguiente y cola */}
      <p className="mt-2.5 truncate text-[16px] font-semibold text-ink-2">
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
        {done ? (
          <MissingList items={missingItems} />
        ) : (
          <QueueList
            items={later}
            skipped={skipped}
            onPick={(id) => useShopSession.getState().focus(id)}
          />
        )}
      </div>

      {/* Zona del pulgar: fija abajo; «Al carro» nunca sale de la pantalla aunque sea baja */}
      <div className="sticky bottom-0 -mx-4 bg-concourse px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-3">
          {target ? (
            <>
              <button type="button" onClick={handleSkip} className={MINOR}>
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
              <button type="button" onClick={handleMissing} className={MINOR}>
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
      </div>
    </div>
  )
}
