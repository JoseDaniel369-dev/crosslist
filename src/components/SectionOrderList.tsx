import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { getSection, type SectionId } from '../data/sections'
import { dragTargetIndex, moveItem } from '../domain/ordering'
import { useReducedMotion } from '../lib/useReducedMotion'
import { MINOR, THUMB_ZONE_ABOVE_NAV } from './buttons'

interface SectionOrderListProps {
  order: readonly SectionId[]
  onChange: (order: SectionId[]) => void
}

interface Drag {
  id: SectionId
  from: number
  to: number
}

interface Session {
  pointerId: number
  from: number
  startY: number
  startScroll: number
  rowHeight: number
  lastY: number
  frame: number
}

/** Menos de esto (px) es un toque, no un arrastre. */
const TAP = 6
const SETTLE_MS = 200
const EDGE = 90
const SCROLL_SPEED = 14

/**
 * Orden de las secciones del súper, editable arrastrando.
 *
 * - La fila arrastrada va 1:1 con el dedo (`transform` directo, sin estado por movimiento);
 *   solo cuando cruza a otro hueco cambia el estado y las demás filas se apartan con una
 *   transición corta.
 * - Al soltar, la fila se asienta en su hueco (200 ms, ease-out) y entonces se guarda el orden.
 * - El asa también se maneja con ↑ ↓ (teclado y lector de pantalla), y el cambio se anuncia.
 * - Cerca del borde de la pantalla, la página se desplaza sola.
 */
export function SectionOrderList({ order, onChange }: SectionOrderListProps) {
  const reduced = useReducedMotion()
  const [drag, setDrag] = useState<Drag | null>(null)
  const [announcement, setAnnouncement] = useState('')
  // Fila elegida con un toque: se mueve con los botones Subir y Bajar (alternativa a arrastrar).
  const [selected, setSelected] = useState<SectionId | null>(null)
  const rows = useRef(new Map<SectionId, HTMLLIElement>())
  const session = useRef<Session | null>(null)
  const timer = useRef<number>(0)

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      if (session.current) cancelAnimationFrame(session.current.frame)
    },
    [],
  )

  function offsetOf(s: Session): number {
    const raw = s.lastY - s.startY + (window.scrollY - s.startScroll)
    const min = -s.from * s.rowHeight
    const max = (order.length - 1 - s.from) * s.rowHeight
    return Math.min(Math.max(raw, min), max)
  }

  function follow(id: SectionId, s: Session) {
    const el = rows.current.get(id)
    if (!el) return
    const offset = offsetOf(s)
    el.style.transition = 'none'
    el.style.transform = `translate3d(0, ${offset}px, 0)`
    const to = dragTargetIndex(s.from, offset, s.rowHeight, order.length)
    setDrag((d) => (d && d.to !== to ? { ...d, to } : d))
  }

  /** Desplaza la página mientras el dedo está cerca del borde, aunque no se mueva. */
  function autoScroll(id: SectionId) {
    const s = session.current
    if (!s) return
    const h = window.innerHeight
    if (s.lastY < EDGE) window.scrollBy(0, -SCROLL_SPEED)
    else if (s.lastY > h - EDGE) window.scrollBy(0, SCROLL_SPEED)
    follow(id, s)
    s.frame = requestAnimationFrame(() => autoScroll(id))
  }

  function start(e: PointerEvent<HTMLButtonElement>, id: SectionId, index: number) {
    if (!e.isPrimary || session.current) return
    const li = rows.current.get(id)
    if (!li) return
    e.currentTarget.setPointerCapture(e.pointerId)
    window.clearTimeout(timer.current)
    const s: Session = {
      pointerId: e.pointerId,
      from: index,
      startY: e.clientY,
      startScroll: window.scrollY,
      rowHeight: li.getBoundingClientRect().height,
      lastY: e.clientY,
      frame: 0,
    }
    session.current = s
    setDrag({ id, from: index, to: index })
    s.frame = requestAnimationFrame(() => autoScroll(id))
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const s = session.current
    if (s && s.pointerId === e.pointerId) s.lastY = e.clientY
  }

  function finish(e: PointerEvent<HTMLButtonElement>, id: SectionId, cancelled: boolean) {
    const s = session.current
    if (!s || s.pointerId !== e.pointerId) return
    cancelAnimationFrame(s.frame)
    session.current = null
    const el = rows.current.get(id)
    const tap = !cancelled && Math.abs(offsetOf(s)) < TAP
    const to =
      cancelled || tap ? s.from : dragTargetIndex(s.from, offsetOf(s), s.rowHeight, order.length)
    if (tap) setSelected((current) => (current === id ? null : id))
    const settle = (to - s.from) * s.rowHeight
    if (el) {
      el.style.transition = reduced ? 'none' : `transform ${SETTLE_MS}ms var(--ease-out)`
      el.style.transform = `translate3d(0, ${settle}px, 0)`
    }
    const commit = () => {
      if (el) {
        el.style.transition = ''
        el.style.transform = ''
      }
      if (to !== s.from) {
        onChange(moveItem(order, s.from, to))
        setAnnouncement(`${getSection(id).name}: posición ${to + 1} de ${order.length}`)
      }
      setDrag(null)
    }
    if (reduced || !el) commit()
    else timer.current = window.setTimeout(commit, SETTLE_MS)
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, id: SectionId, index: number) {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!step) return
    e.preventDefault()
    const to = index + step
    if (to < 0 || to >= order.length) return
    onChange(moveItem(order, index, to))
    setAnnouncement(`${getSection(id).name}: posición ${to + 1} de ${order.length}`)
  }

  function step(delta: -1 | 1) {
    const index = selected ? order.indexOf(selected) : -1
    const to = index + delta
    if (!selected || index < 0 || to < 0 || to >= order.length) return
    onChange(moveItem(order, index, to))
    setAnnouncement(`${getSection(selected).name}: posición ${to + 1} de ${order.length}`)
  }

  const selectedIndex = selected ? order.indexOf(selected) : -1

  /** Cuánto se aparta cada fila mientras otra se arrastra por encima. */
  function shift(index: number, id: SectionId): number {
    if (!drag || id === drag.id) return 0
    if (drag.from < drag.to && index > drag.from && index <= drag.to) return -1
    if (drag.from > drag.to && index >= drag.to && index < drag.from) return 1
    return 0
  }

  return (
    <div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <ol aria-label="Orden de las secciones" className="border-t-[1.5px] border-rule">
        {order.map((id, index) => {
          const dragging = drag?.id === id
          const moved = shift(index, id)
          return (
            <li
              key={id}
              ref={(el) => {
                if (el) rows.current.set(id, el)
                else rows.current.delete(id)
              }}
              style={
                !dragging && moved ? { transform: `translate3d(0, ${moved * 100}%, 0)` } : undefined
              }
              className={`relative flex h-15 items-center gap-3 border-b-[1.5px] border-rule pl-1 ${
                dragging || selected === id
                  ? 'z-10 border-t-[1.5px] bg-concourse-2'
                  : drag && !reduced
                    ? 'transition-transform duration-200 ease-out'
                    : ''
              }`}
            >
              <span className="w-8 shrink-0 text-center font-flap text-[26px] leading-none tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1 truncate text-[18px] font-bold">
                {getSection(id).name}
              </span>
              <button
                type="button"
                aria-label={`Mover ${getSection(id).name}. Arrastra, usa las flechas o pulsa para elegirla`}
                onPointerDown={(e) => start(e, id, index)}
                onPointerMove={move}
                onPointerUp={(e) => finish(e, id, false)}
                onPointerCancel={(e) => finish(e, id, true)}
                onKeyDown={(e) => onKey(e, id, index)}
                onClick={(e) => {
                  // Enter o Espacio llegan como clic sin puntero; con puntero lo decide `finish`.
                  if (e.detail === 0) setSelected((current) => (current === id ? null : id))
                }}
                aria-pressed={selected === id}
                style={{ touchAction: 'none' }}
                className="grid size-14 shrink-0 cursor-grab place-items-center rounded-xl text-ink-2 active:cursor-grabbing"
              >
                <GripVertical aria-hidden className="size-6" strokeWidth={2.5} />
              </button>
            </li>
          )
        })}
      </ol>

      {selected && selectedIndex >= 0 && (
        <div className={THUMB_ZONE_ABOVE_NAV}>
          <p className="mb-2 truncate text-[16px] font-extrabold">
            Mover «{getSection(selected).name}»
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={selectedIndex === 0}
              className={`${MINOR} min-w-0! flex-1 gap-1.5! px-2!`}
            >
              <ArrowUp aria-hidden className="size-5" strokeWidth={2.75} />
              Subir
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={selectedIndex === order.length - 1}
              className={`${MINOR} min-w-0! flex-1 gap-1.5! px-2!`}
            >
              <ArrowDown aria-hidden className="size-5" strokeWidth={2.75} />
              Bajar
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className={`${MINOR} min-w-0! flex-1 gap-1.5! px-2!`}
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
