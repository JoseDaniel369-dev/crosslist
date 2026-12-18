import { NavLink, Outlet } from 'react-router'

const NAV = [
  { to: '/', label: 'Lista', end: true },
  { to: '/comprar', label: 'Comprar', end: false },
  { to: '/tiendas', label: 'Tiendas', end: false },
  { to: '/ajustes', label: 'Ajustes', end: false },
]

/** Marco provisional: cabecera, contenido y navegación inferior (zona del pulgar). */
export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <p translate="no" className="text-lg font-semibold">
          CrossList
        </p>
      </header>

      <main className="flex-1 px-4">
        <Outlet />
      </main>

      <nav
        aria-label="Principal"
        className="sticky bottom-0 grid grid-cols-4 border-t border-rule bg-concourse pb-[env(safe-area-inset-bottom)]"
      >
        {NAV.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `grid h-14 place-items-center text-sm ${isActive ? 'font-extrabold' : 'font-semibold text-ink-2'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
