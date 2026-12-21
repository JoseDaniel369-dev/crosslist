import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'

const BASE_TITLE = 'CrossList'

/**
 * Each screen sets the tab title (2.4.2) and, when navigating inside the
 * app, focus moves to the new content: a screen reader announces it, which
 * does not happen by itself in a single-page app. The first load does not move focus.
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
