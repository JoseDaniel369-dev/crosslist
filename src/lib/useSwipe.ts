import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'

interface SwipeOptions {
  /** Deslizar a la derecha. */
  onRight: () => void
  /** Deslizar a la izquierda. */
  onLeft: () => void
  enabled: boolean
  /** With reduced motion the element follows the finger but returns without animating. */
  reduced: boolean
}

/** Fraction of the width from which the gesture is confirmed. */
const DISTANCE = 0.34
/** Speed (px/ms) from which a short gesture is also confirmed. */
const VELOCITY = 0.55
/** Minimum travel (px) for a fast gesture to count: a brush is not a gesture. */
const MIN_FLICK = 64
/** Minimum horizontal movement to decide it is a gesture and not a tap. */
const INTENT = 10
/** Beyond this fraction of the width the element resists (rubber band). */
const TRAVEL = 0.55
/** Cancel: elastic return with the drawer curve; the user changed their mind. */
const RETURN = 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1)'
/** Confirm: it is the system's response, so it returns crisply. */
const COMMIT = 'transform 180ms var(--ease-out)'
const CONTROLS = 'input, button, a, textarea, select, [role="button"]'

interface Drag {
  pointerId: number
  x0: number
  y0: number
  x: number
  t: number
  velocity: number
  active: boolean
  width: number
}

/**
 * Swipe left or right over an element (Al carro / Saltar).
 *
 * - While the finger is down, the element moves 1:1 with it: `transform` is written
 *   directly, with no React state or transition.
 * - On release, it returns with a CSS transition (it can be caught halfway) and, if it passed
 *   the distance or speed threshold, the action fires at the same time.
 * - `touch-action: pan-y`: vertical scrolling still belongs to the browser.
 */
export function useSwipe<T extends HTMLElement, U extends HTMLElement>(options: SwipeOptions) {
  const target = useRef<T>(null)
  const underlay = useRef<U>(null)
  const drag = useRef<Drag | null>(null)
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })

  function paint(x: number, transition: string) {
    const el = target.current
    if (!el) return
    el.style.transition = transition
    el.style.transform = x === 0 ? '' : `translate3d(${x}px, 0, 0)`
    if (underlay.current) {
      underlay.current.style.transition =
        transition === 'none' ? 'none' : 'opacity 200ms var(--ease-out)'
      underlay.current.dataset.side = x > 0 ? 'right' : x < 0 ? 'left' : ''
      underlay.current.style.opacity = String(Math.min(Math.abs(x) / 48, 1))
    }
  }

  function end(e: ReactPointerEvent<T>, cancelled: boolean) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    drag.current = null
    if (!d.active) return
    const dx = d.x - d.x0
    const committed =
      !cancelled &&
      (Math.abs(dx) > d.width * DISTANCE ||
        (Math.abs(dx) >= MIN_FLICK && Math.abs(d.velocity) > VELOCITY))
    // A slow return with a finger moving the opposite way confirms nothing.
    const direction = dx === 0 ? 0 : Math.sign(dx)
    const agrees = d.velocity === 0 || Math.sign(d.velocity) === direction
    const confirmed = committed && agrees
    paint(0, latest.current.reduced ? 'none' : confirmed ? COMMIT : RETURN)
    if (confirmed) {
      if (direction > 0) latest.current.onRight()
      else if (direction < 0) latest.current.onLeft()
    }
  }

  return {
    ref: target,
    underlayRef: underlay,
    props: {
      style: { touchAction: 'pan-y' } as const,
      onPointerDown(e: ReactPointerEvent<T>) {
        if (!latest.current.enabled || !e.isPrimary) return
        if ((e.target as HTMLElement).closest(CONTROLS)) return
        const el = e.currentTarget
        drag.current = {
          pointerId: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          x: e.clientX,
          t: e.timeStamp,
          velocity: 0,
          active: false,
          width: el.getBoundingClientRect().width,
        }
      },
      onPointerMove(e: ReactPointerEvent<T>) {
        const d = drag.current
        if (!d || d.pointerId !== e.pointerId) return
        const dx = e.clientX - d.x0
        if (!d.active) {
          if (Math.abs(e.clientY - d.y0) > Math.abs(dx) || Math.abs(dx) < INTENT) return
          d.active = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        const dt = Math.max(e.timeStamp - d.t, 1)
        // Smoothed speed: a single odd event does not decide the gesture.
        d.velocity = 0.6 * ((e.clientX - d.x) / dt) + 0.4 * d.velocity
        d.x = e.clientX
        d.t = e.timeStamp
        const limit = d.width * TRAVEL
        const over = Math.max(Math.abs(dx) - limit, 0)
        paint(Math.sign(dx) * (Math.min(Math.abs(dx), limit) + over * 0.2), 'none')
      },
      onPointerUp: (e: ReactPointerEvent<T>) => end(e, false),
      onPointerCancel: (e: ReactPointerEvent<T>) => end(e, true),
    },
  }
}
