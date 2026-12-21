import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BACK_BUTTON, MINOR, PRIMARY, THUMB_ZONE } from '../components/buttons'
import { FlapBoard } from '../components/flap/FlapBoard'
import { ProfileFields } from '../components/ProfileFields'
import { TextField } from '../components/TextField'
import { signInWithGoogle } from '../api/accountLink'
import { cleanName, nextColor } from '../domain/members'
import { useApp } from '../state/app'
import { adoptAccount, createAndConnectHousehold } from '../state/sync'
import { SessionError } from './Gate'
import { Splash } from './Splash'

const STEPS = 3
const DEFAULT_HOUSEHOLD_NAME = 'Mi hogar'
const SAMPLE_WORDS = ['LECHE', 'PAN DE BARRA', 'TOMATES PERA', 'HUEVOS L', 'AGUA MINERAL', 'CAFÉ']
const CYCLE_MS = 2200
/** The board only changes twice: motion lasting more than 5 s would need a pause button. */
const CHANGES = 2

/** A split-flap board that settles on products: it shows the idea without explaining it. */
function SampleBoard() {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (index >= CHANGES) return
    const timer = setTimeout(() => setIndex((i) => i + 1), CYCLE_MS)
    return () => clearTimeout(timer)
  }, [index])
  return (
    <section className="rounded-[22px] bg-board px-4 pt-4 pb-[18px] text-flap-ink">
      <FlapBoard text={SAMPLE_WORDS[index]!} className="h-[124px]" />
    </section>
  )
}

/**
 * Three-step onboarding: what it is, who you are and what your household is called.
 * Whoever comes through an invite does not go through here (see JoinScreen).
 */
export function WelcomeScreen() {
  const navigate = useNavigate()
  const phase = useApp((s) => s.phase)
  const error = useApp((s) => s.error)
  const householdId = useApp((s) => s.householdId)

  // The direction of the last step change decides which side the new content enters from.
  const [nav, setNav] = useState({ step: 1, dir: 1 })
  const step = nav.step
  const setStep = (next: number) =>
    setNav((prev) => ({ step: next, dir: next >= prev.step ? 1 : -1 }))
  const [name, setName] = useState('')
  const [color, setColor] = useState<string>(() => nextColor([]))
  const [householdName, setHouseholdName] = useState(DEFAULT_HOUSEHOLD_NAME)
  const [nameError, setNameError] = useState<string | null>(null)
  const [homeError, setHomeError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const homeRef = useRef<HTMLInputElement>(null)
  const [creating, setCreating] = useState(false)
  const [failed, setFailed] = useState(false)
  const [googleState, setGoogleState] = useState<'idle' | 'busy' | 'none' | 'error'>('idle')

  if (phase === 'error') return <SessionError message={error} />
  if (phase === 'booting') return <Splash />
  if (householdId) return <Navigate to="/" replace />

  const displayName = cleanName(name)
  const homeName = cleanName(householdName, 60)

  async function create() {
    if (creating) return
    if (!homeName) {
      setHomeError('Pon un nombre al hogar.')
      homeRef.current?.focus()
      return
    }
    if (!displayName) return
    setCreating(true)
    setFailed(false)
    try {
      await createAndConnectHousehold(homeName, { displayName, color })
      navigate('/', { replace: true })
    } catch (e) {
      console.error('crear hogar:', e)
      setCreating(false)
      setFailed(true)
    }
  }

  /** New device: signing in with the linked Google account recovers the household. */
  async function recoverWithGoogle() {
    setGoogleState('busy')
    try {
      const result = await signInWithGoogle()
      if (result.status === 'cancelled') {
        setGoogleState('idle')
        return
      }
      const outcome = await adoptAccount(result)
      if (outcome === 'recovered') navigate('/', { replace: true })
      else setGoogleState('none')
    } catch (e) {
      console.error('entrar con Google:', e)
      setGoogleState('error')
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <header className="flex h-14 items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            aria-label="Paso anterior"
            className={BACK_BUTTON}
          >
            <ChevronLeft aria-hidden className="size-7" strokeWidth={2.5} />
          </button>
        ) : (
          <p className="font-flap text-[26px] leading-none font-extrabold tracking-[0.02em] uppercase">
            CrossList
          </p>
        )}
        <div className="flex items-center gap-3">
          <p className="text-[15px] font-bold text-ink-2 tabular-nums">
            Paso {step} de {STEPS}
          </p>
          {/* The same cells as the section strip; the text already says the step, so it does not rely on the fill. */}
          <div aria-hidden="true" className="flex gap-1">
            {Array.from({ length: STEPS }, (_, i) => (
              <span
                key={i}
                className={`h-3.5 w-5 rounded-[4px] transition-colors duration-200 ease-out motion-reduce:transition-none ${i < step ? 'bg-ink' : 'border-[1.5px] border-outline'}`}
              />
            ))}
          </div>
        </div>
      </header>

      <main
        key={step}
        className="slide mt-3 flex-1"
        style={{ '--dx': `${nav.dir * 16}px` } as React.CSSProperties}
      >
        {step === 1 && (
          <>
            <SampleBoard />
            <h1 className="mt-6 text-[32px] leading-[1.1] font-extrabold text-balance">
              Tu compra, un producto a la vez
            </h1>
            <p className="mt-3 text-[18px] leading-snug font-semibold text-ink-2">
              Fijas el siguiente de la lista, lo metes al carro y aparece el que sigue, en el orden
              en que recorres el súper. Sin releer nada.
            </p>
            <button
              type="button"
              disabled={googleState === 'busy'}
              onClick={() => void recoverWithGoogle()}
              className="mt-2 flex min-h-14 items-center text-[17px] font-extrabold underline underline-offset-4"
            >
              {googleState === 'busy' ? 'Conectando…' : 'Ya tengo cuenta: entrar con Google'}
            </button>
            <p role="status" className="text-[15px] font-semibold text-ink-2">
              {googleState === 'none' && 'Esa cuenta de Google no tiene ningún hogar todavía.'}
              {googleState === 'error' && 'No se pudo entrar con Google. Inténtalo de nuevo.'}
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-balance">
              ¿Cómo te llamas?
            </h1>
            <p className="mt-3 mb-6 text-[18px] leading-snug font-semibold text-ink-2">
              Así verá tu hogar quién añade y quién tacha cada producto.
            </p>
            <ProfileFields
              name={name}
              color={color}
              onName={(value) => {
                setName(value)
                setNameError(null)
              }}
              onColor={setColor}
              autoFocus
              nameError={nameError}
              nameRef={nameRef}
            />
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-balance">
              Pon nombre a tu hogar
            </h1>
            <p className="mt-3 mb-6 text-[18px] leading-snug font-semibold text-ink-2">
              Es el grupo que comparte la lista en tiempo real. Podrás invitar a más gente desde
              Ajustes.
            </p>
            <TextField
              label="Nombre del hogar"
              value={householdName}
              onChange={(value) => {
                setHouseholdName(value)
                setHomeError(null)
              }}
              error={homeError}
              inputRef={homeRef}
              maxLength={60}
              enterKeyHint="done"
              onKeyDown={(e) => {
                if (e.key === 'Enter') void create()
              }}
            />
            {failed && (
              <p role="alert" className="mt-5 text-[16px] font-bold text-missing-ink">
                No se ha podido crear el hogar. Comprueba la conexión y vuelve a intentarlo.
              </p>
            )}
            <p className="mt-6 text-[16px] font-semibold text-ink-2">
              ¿Te han invitado a un hogar? Abre el enlace de invitación en este dispositivo.
            </p>
          </>
        )}
      </main>

      <div className={THUMB_ZONE}>
        {step === 1 && (
          <>
            <Link to="/probar" className={`${MINOR} mb-3 w-full`}>
              Probar con una lista de ejemplo
            </Link>
            <button type="button" onClick={() => setStep(2)} className={PRIMARY}>
              Empezar
            </button>
          </>
        )}
        {step === 2 && (
          <button
            type="button"
            onClick={() => {
              if (!displayName) {
                setNameError('Escribe tu nombre.')
                nameRef.current?.focus()
                return
              }
              setStep(3)
            }}
            className={PRIMARY}
          >
            Siguiente
          </button>
        )}
        {step === 3 && (
          <button
            type="button"
            onClick={() => void create()}
            disabled={creating}
            className={PRIMARY}
          >
            {creating ? 'Creando…' : 'Crear mi hogar'}
          </button>
        )}
      </div>
    </div>
  )
}
