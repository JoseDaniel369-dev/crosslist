import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { readInvite } from '../api/households'
import { MINOR, PRIMARY, THUMB_ZONE } from '../components/buttons'
import { ProfileFields } from '../components/ProfileFields'
import { cleanName, nextColor } from '../domain/members'
import type { Invite } from '../domain/types'
import { selectMe, useApp } from '../state/app'
import { joinAndConnectHousehold } from '../state/sync'
import { SessionError } from './Gate'
import { Splash } from './Splash'

type InviteState =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'offline' }
  | { status: 'ok'; invite: Invite }

/**
 * Invite link (`/unirse/:code`): says who invites you and to which household,
 * asks for a name and color, and adds you. No sign-up.
 */
export function JoinScreen() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const phase = useApp((s) => s.phase)
  const error = useApp((s) => s.error)
  const currentHousehold = useApp((s) => s.householdId)
  const me = useApp(selectMe)

  const [invite, setInvite] = useState<InviteState>({ status: 'loading' })
  const [name, setName] = useState<string | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [nameError, setNameError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (phase !== 'ready') return
    let cancelled = false
    readInvite(code).then(
      (found) => {
        if (!cancelled) setInvite(found ? { status: 'ok', invite: found } : { status: 'invalid' })
      },
      (error) => {
        // Without a network we do not know whether the invite is valid: it is not treated as invalid.
        console.error('invitación:', error)
        if (!cancelled) setInvite({ status: 'offline' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [phase, code, attempt])

  if (phase === 'error') return <SessionError message={error} />
  if (phase === 'booting') return <Splash />
  if (invite.status === 'ok' && currentHousehold === invite.invite.householdId) {
    return <Navigate to="/" replace />
  }

  const shownName = name ?? me?.displayName ?? ''
  const shownColor = color ?? me?.color ?? nextColor([])
  const displayName = cleanName(shownName)

  async function join() {
    if (invite.status !== 'ok' || joining) return
    if (!displayName) {
      setNameError('Escribe tu nombre.')
      nameRef.current?.focus()
      return
    }
    setJoining(true)
    setFailed(false)
    try {
      await joinAndConnectHousehold(code, { displayName, color: shownColor })
      navigate('/', { replace: true })
    } catch (e) {
      console.error('unirse:', e)
      setJoining(false)
      setFailed(true)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <header className="flex h-14 items-center">
        <p className="font-flap text-[26px] leading-none font-extrabold tracking-[0.02em] uppercase">
          CrossList
        </p>
      </header>

      {invite.status === 'loading' && (
        <main className="mt-3 flex-1" aria-busy="true">
          <div className="h-9 w-4/5 rounded-md bg-concourse-2" />
          <div className="mt-4 h-5 w-full rounded-md bg-concourse-2" />
          <div className="mt-2 h-5 w-2/3 rounded-md bg-concourse-2" />
        </main>
      )}

      {invite.status === 'offline' && (
        <>
          <main className="enter mt-3 flex-1">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-balance">
              No se puede comprobar la invitación
            </h1>
            <p className="mt-3 text-[18px] leading-snug font-semibold text-ink-2">
              Para unirte hace falta conexión. Comprueba la red y vuelve a intentarlo.
            </p>
          </main>
          <div className={THUMB_ZONE}>
            <button
              type="button"
              onClick={() => {
                setInvite({ status: 'loading' })
                setAttempt(attempt + 1)
              }}
              className={PRIMARY}
            >
              Reintentar
            </button>
          </div>
        </>
      )}

      {invite.status === 'invalid' && (
        <>
          <main className="enter mt-3 flex-1">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-balance">
              Esta invitación ya no vale
            </h1>
            <p className="mt-3 text-[18px] leading-snug font-semibold text-ink-2">
              El enlace está mal copiado, se ha borrado o ha caducado (valen 7 días). Pídele a quien
              te invitó que te mande uno nuevo.
            </p>
          </main>
          <div className={THUMB_ZONE}>
            <Link to="/" className={`${MINOR} w-full`}>
              Ir al inicio
            </Link>
          </div>
        </>
      )}

      {invite.status === 'ok' && (
        <>
          <main className="enter mt-3 flex-1">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-balance">
              {invite.invite.inviterName} te invita a {invite.invite.householdName}
            </h1>
            <p className="mt-3 mb-6 text-[18px] leading-snug font-semibold text-ink-2">
              Compartiréis la lista de la compra en tiempo real: lo que tache uno desaparece de la
              cola del otro.
            </p>
            <ProfileFields
              name={shownName}
              color={shownColor}
              onName={(value) => {
                setName(value)
                setNameError(null)
              }}
              onColor={setColor}
              nameError={nameError}
              nameRef={nameRef}
            />
            {currentHousehold && (
              <p className="mt-5 text-[16px] font-semibold text-ink-2">
                Ya tienes otro hogar en este dispositivo. Al unirte pasarás a ver este.
              </p>
            )}
            {failed && (
              <p role="alert" className="mt-5 text-[16px] font-bold text-missing-ink">
                No se ha podido unir. Comprueba la conexión y vuelve a intentarlo.
              </p>
            )}
          </main>
          <div className={THUMB_ZONE}>
            <button
              type="button"
              onClick={() => void join()}
              disabled={joining}
              className={PRIMARY}
            >
              {joining ? 'Uniéndome…' : `Unirme a ${invite.invite.householdName}`}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
