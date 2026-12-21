import { Navigate, Outlet } from 'react-router'
import { useApp } from '../state/app'
import { bootApp } from '../state/sync'
import { MINOR } from '../components/buttons'
import { Splash } from './Splash'

/** Session error: almost always, the first time without a connection. */
export function SessionError({ message }: { message: string | null }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-4">
      <h1 className="text-[28px] leading-tight font-extrabold">No podemos arrancar todavía</h1>
      <p className="mt-2 text-[17px] font-semibold text-ink-2">
        {message ?? 'Ha fallado el inicio de sesión.'}
      </p>
      <button type="button" onClick={() => void bootApp()} className={`${MINOR} mt-6 w-full`}>
        Reintentar
      </button>
    </div>
  )
}

/**
 * App gate: without a household on this device it sends you to onboarding; with one it
 * waits to know it exists (almost instant: it comes from the local cache).
 */
export function Gate() {
  const phase = useApp((s) => s.phase)
  const error = useApp((s) => s.error)
  const householdId = useApp((s) => s.householdId)
  const checked = useApp((s) => s.householdChecked)

  if (phase === 'error') return <SessionError message={error} />
  if (phase === 'booting') return <Splash />
  if (!householdId) return <Navigate to="/bienvenida" replace />
  if (!checked) return <Splash />
  return <Outlet />
}
