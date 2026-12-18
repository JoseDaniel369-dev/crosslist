import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'

const BASE_TITLE = 'CrossList'

/**
 * Cada pantalla pone su título a la pestaña (2.4.2) y, al navegar dentro de la
 * app, el foco pasa al contenido nuevo: un lector de pantalla lo anuncia, que
 * en una app de una sola página no ocurre solo. La primera carga no mueve el foco.
 */
export function RouteEffects() {
  const { pathname } = useLocation()
  const matches = useMatches()
  const first = useRef(true)
  const title = [...matches]
    .reverse()
    .find((m) => (m.handle as { title?: string } | undefined)?.title)?.handle as
    { title?: string } | undefined

  useEffect(() => {
    document.title = title?.title ? `${title.title} · ${BASE_TITLE}` : BASE_TITLE
    if (first.current) {
      first.current = false
      return
    }
    const target =
      document.querySelector<HTMLElement>('main') ?? document.querySelector<HTMLElement>('h1')
    if (target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
  }, [pathname, title?.title])

  return <Outlet />
}
