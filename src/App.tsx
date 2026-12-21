import { History, ListChecks, Settings, ShoppingCart, Store } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Avatar } from './components/Avatar'
import { describePresence, isShopping } from './domain/presence'
import { useNow } from './lib/useNow'
import { useApp } from './state/app'

const NAV = [
  { to: '/', label: 'Lista', end: true, Icon: ListChecks },
  { to: '/comprar', label: 'Comprar', end: false, Icon: ShoppingCart },
  { to: '/historial', label: 'Historial', end: false, Icon: History },
  { to: '/tiendas', label: 'Tiendas', end: false, Icon: Store },
  { to: '/ajustes', label: 'Ajustes', end: false, Icon: Settings },
]

/** Pestaña activa según la ruta (-1 si ninguna: p. ej. «/compartir»). */
function activeIndex(pathname: string): number {
  return NAV.findIndex(({ to, end }) =>
    end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`),
  )
}

/** «Ana está en Lácteos · 5/12»: quién del hogar está comprando ahora. No ocupa sitio si nadie. */
function PresenceTag() {
  const uid = useApp((s) => s.uid)
  const members = useApp((s) => s.members)
  const sessions = useApp((s) => s.sessions)
  const now = useNow()
  const shopping = sessions.filter((s) => s.uid !== uid && isShopping(s, now))
  const memberOf = (id: string) => members.find((m) => m.uid === id)
  const nameOf = (id: string) => memberOf(id)?.displayName ?? 'Alguien'
  const first = shopping[0]
  const text = !first
    ? ''
    : shopping.length === 1
      ? describePresence(nameOf(first.uid), first)
      : `${shopping.map((s) => nameOf(s.uid)).join(' y ')} están comprando`
  return (
    <div className="flex min-w-0 items-center gap-2">
      {/* Los avatares son decorativos: el texto dice quién es. Misma altura con o sin ellos. */}
      {shopping.slice(0, 3).map((s) => (
        <Avatar
          key={s.uid}
          name={nameOf(s.uid)}
          color={memberOf(s.uid)?.color ?? '#555555'}
          size={24}
        />
      ))}
      <p role="status" className="min-w-0 truncate text-[14px] font-bold text-ink-2">
        {text}
      </p>
    </div>
  )
}

/** Marco provisional: cabecera, contenido y navegación inferior (zona del pulgar). */
export function AppShell() {
  const { pathname } = useLocation()
  const active = activeIndex(pathname)
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-[560px] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <div className="flex h-8 items-center justify-between gap-3">
          <p
            translate="no"
            className="shrink-0 font-flap text-[28px] leading-none font-extrabold tracking-[0.02em] uppercase"
          >
            CrossList
          </p>
          <PresenceTag />
        </div>
      </header>

      {/* key: cada pantalla entra con una sola animación corta; la barra inferior no se mueve. */}
      <main key={pathname} className="screen mx-auto w-full max-w-[560px] flex-1 px-4">
        <Outlet />
      </main>

      <nav
        aria-label="Principal"
        className="sticky bottom-0 border-t border-rule bg-concourse pb-[env(safe-area-inset-bottom)]"
      >
        {/* El fondo y el borde van a todo el ancho; las pestañas, al de la columna, para no quedar lejos de ella en escritorio. */}
        <div className="relative mx-auto grid max-w-[560px] grid-cols-5">
          {/* Indicador de la pestaña activa: desliza entre pestañas (sin amarillo: es solo orientación). */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-px left-0 h-[3px] w-1/5 transition-[transform,opacity] duration-180 ease-in-out motion-reduce:transition-none"
            style={{
              transform: `translateX(${Math.max(active, 0) * 100}%)`,
              opacity: active < 0 ? 0 : 1,
            }}
          >
            <span className="mx-auto block h-full w-10 rounded-b-[3px] bg-ink" />
          </span>
          {NAV.map(({ to, label, end, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `press flex h-14 flex-col items-center justify-center gap-0.5 text-[12px] leading-none ${isActive ? 'font-extrabold' : 'font-semibold text-ink-2'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon aria-hidden className="size-5" strokeWidth={isActive ? 3 : 2.5} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
