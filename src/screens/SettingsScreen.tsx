import {
  CircleUser,
  Copy,
  Database,
  Download,
  Gamepad2,
  House,
  LogOut,
  Palette,
  Share2,
  ShoppingCart,
  Trash2,
  Upload,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { linkedAccount, linkGoogle } from '../api/accountLink'
import { renameHousehold, saveMemberProfile } from '../api/households'
import { importBackup } from '../api/privacy'
import { Avatar } from '../components/Avatar'
import { BoardPlate } from '../components/BoardPlate'
import { MINOR } from '../components/buttons'
import { SwitchRow } from '../components/SwitchRow'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { ColorPicker } from '../components/ColorPicker'
import { TextField } from '../components/TextField'
import { backupFileName, buildBackup, parseBackup, type Backup } from '../domain/backup'
import { cleanName, MAX_NAME_LENGTH } from '../domain/members'
import { setBadge, ensureBadgePermission } from '../lib/badge'
import { canBadge, canKeepAwake, canSpeak, canVibrate } from '../lib/device'
import { downloadText } from '../lib/download'
import { errorCode } from '../api/errors'
import { copyText, inviteMessage, inviteUrl, shareOrCopy } from '../lib/share'
import { selectMe, useApp } from '../state/app'
import { getInviteCode } from '../state/invites'
import { usePrefs } from '../state/prefs'
import { adoptAccount, deleteEverything, leaveCurrentHousehold, updateBadge } from '../state/sync'
import { countLabel } from '../domain/plural'

function Section({
  title,
  Icon,
  children,
}: {
  title: string
  Icon: LucideIcon
  children: ReactNode
}) {
  return (
    <section className="border-t-[1.5px] border-rule py-6 first:border-t-0 first:pt-4">
      <h2 className="mb-4 flex items-center gap-3 text-[22px] leading-tight font-extrabold">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-board text-flap-ink"
        >
          <Icon className="size-5" strokeWidth={2.75} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

export function SettingsScreen() {
  const uid = useApp((s) => s.uid)
  const householdId = useApp((s) => s.householdId)
  const household = useApp((s) => s.household)
  const members = useApp((s) => s.members)
  const me = useApp(selectMe)

  const prefs = usePrefs()
  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [homeDraft, setHomeDraft] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<'idle' | 'confirm' | 'busy'>('idle')
  const [linking, setLinking] = useState(false)
  const [pendingImport, setPendingImport] = useState<Backup | null>(null)
  const [importing, setImporting] = useState(false)
  const [erasing, setErasing] = useState<'idle' | 'confirm' | 'busy'>('idle')
  const fileInput = useRef<HTMLInputElement>(null)
  // When a confirmation opens, focus moves to its first button (the one that opened it disappears).
  const cancelImport = useRef<HTMLButtonElement>(null)
  const cancelErase = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (pendingImport) cancelImport.current?.focus()
  }, [pendingImport])
  useEffect(() => {
    if (erasing === 'confirm') cancelErase.current?.focus()
  }, [erasing])
  const stores = useApp((s) => s.stores)
  const products = useApp((s) => s.products)
  const templates = useApp((s) => s.templates)
  const trips = useApp((s) => s.trips)
  const account = linkedAccount()

  if (!uid || !householdId || !household) return null

  async function changeBadge(on: boolean) {
    if (!on) {
      prefs.set({ badge: false })
      setBadge(0)
      return
    }
    // iPhone requires notification permission for the icon number; Android does not.
    const allowed = await ensureBadgePermission()
    if (!allowed) {
      toast.error('Sin el permiso de notificaciones, el icono no puede enseñar el número.')
      return
    }
    prefs.set({ badge: true })
    updateBadge()
  }

  const myName = nameDraft ?? me?.displayName ?? ''
  const myColor = me?.color ?? '#475569'
  const homeName = homeDraft ?? household.name

  function commitName() {
    const clean = cleanName(nameDraft ?? '')
    if (clean && clean !== me?.displayName) {
      saveMemberProfile(householdId!, uid!, { displayName: clean, color: myColor }, !!me)
    }
    setNameDraft(null)
  }

  function commitHousehold() {
    const clean = cleanName(homeDraft ?? '', 60)
    if (clean && clean !== household!.name) renameHousehold(householdId!, clean)
    setHomeDraft(null)
  }

  async function leave() {
    setLeaving('busy')
    try {
      await leaveCurrentHousehold()
    } catch (error) {
      console.error('salir del hogar:', error)
      toast.error('No se pudo salir del hogar. Comprueba la conexión y vuelve a intentarlo.')
      setLeaving('idle')
    }
  }

  async function connectGoogle() {
    setLinking(true)
    try {
      const result = await linkGoogle()
      if (result.status === 'linked') {
        toast('Cuenta de Google vinculada. Podrás recuperar tu hogar en otro móvil.')
      } else if (result.status === 'switched') {
        const outcome = await adoptAccount(result)
        toast(
          outcome === 'recovered'
            ? 'Has entrado con tu cuenta de Google y se ha recuperado tu hogar.'
            : 'Has entrado con tu cuenta de Google. No tenía ningún hogar.',
        )
      }
    } catch (error) {
      console.error('vincular con Google:', error)
      toast.error(
        errorCode(error) === 'auth/operation-not-allowed'
          ? 'El acceso con Google aún no está activado en este proyecto.'
          : 'No se pudo vincular con Google. Inténtalo de nuevo.',
      )
    } finally {
      setLinking(false)
    }
  }

  function exportBackup() {
    const backup = buildBackup(
      { householdName: household!.name, stores, products: products.values(), templates, trips },
      Date.now(),
    )
    downloadText(backupFileName(Date.now()), JSON.stringify(backup))
    toast('Copia descargada.')
  }

  async function chooseFile(file: File | undefined) {
    if (!file) return
    const result = parseBackup(await file.text())
    if (!result.ok) {
      toast.error(result.reason)
      return
    }
    setPendingImport(result.backup)
  }

  async function confirmImport() {
    if (!pendingImport) return
    setImporting(true)
    try {
      const done = await importBackup(householdId!, pendingImport, templates.length)
      toast(
        `Copia importada: ${countLabel(done.products, 'producto', 'productos')}, ${countLabel(done.trips, 'compra nueva', 'compras nuevas')} y ${countLabel(done.templates, 'plantilla', 'plantillas')}.`,
      )
      setPendingImport(null)
    } catch (error) {
      console.error('importar la copia:', error)
      toast.error('No se pudo importar la copia. Comprueba la conexión y vuelve a intentarlo.')
    } finally {
      setImporting(false)
    }
  }

  async function eraseEverything() {
    setErasing('busy')
    try {
      await deleteEverything()
    } catch (error) {
      console.error('borrar mis datos:', error)
      toast.error('No se pudo borrar todo. Comprueba la conexión y vuelve a intentarlo.')
      setErasing('confirm')
    }
  }

  function invitePayload() {
    const inviter = me?.displayName ?? 'Alguien'
    const code = getInviteCode(householdId!, uid!, household!.name, inviter)
    return {
      title: 'Invitación a CrossList',
      text: inviteMessage(inviter, household!.name),
      url: inviteUrl(window.location.origin, code),
    }
  }

  async function invite() {
    const result = await shareOrCopy(invitePayload())
    if (result === 'copied') toast('Invitación copiada. Pégala en el chat.')
    if (result === 'failed') toast.error('No se ha podido compartir la invitación.')
  }

  async function copyLink() {
    const ok = await copyText(invitePayload().url)
    if (ok) toast('Enlace copiado.')
    else toast.error('No se ha podido copiar el enlace.')
  }

  return (
    <div className="pb-6">
      <BoardPlate asHeading title="Ajustes" />

      <Section title="Tú" Icon={UserRound}>
        <div className="space-y-5">
          <div className="flex items-end gap-3">
            <TextField
              label="Tu nombre"
              value={myName}
              onChange={setNameDraft}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              maxLength={MAX_NAME_LENGTH}
              enterKeyHint="done"
              autoComplete="given-name"
              className="min-w-0 flex-1"
            />
            <Avatar name={myName} color={myColor} size={56} />
          </div>
          <ColorPicker
            label="Tu color"
            value={myColor}
            onChange={(color) =>
              saveMemberProfile(
                householdId,
                uid,
                { displayName: cleanName(myName) ?? me?.displayName ?? 'Yo', color },
                !!me,
              )
            }
          />
        </div>
      </Section>

      <Section title="Aspecto" Icon={Palette}>
        <p className="-mt-2 mb-4 text-[15px] font-semibold text-ink-2">Solo en este dispositivo.</p>
        <ChoiceGroup
          label="Tema"
          value={prefs.theme}
          options={[
            { value: 'system', label: 'Automático' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
          onChange={(theme) => prefs.set({ theme })}
        />
        <div className="mt-3">
          <SwitchRow
            label="Alto contraste"
            description="Blanco y negro puros, con bordes marcados. Sustituye al tema."
            checked={prefs.contrast}
            onChange={(contrast) => prefs.set({ contrast })}
          />
        </div>
      </Section>

      <Section title="Compra" Icon={ShoppingCart}>
        <p className="-mt-2 mb-2 text-[15px] font-semibold text-ink-2">Solo en este dispositivo.</p>
        {canKeepAwake() && (
          <SwitchRow
            label="Pantalla encendida"
            description="No se apaga mientras haces la compra."
            checked={prefs.keepAwake}
            onChange={(keepAwake) => prefs.set({ keepAwake })}
          />
        )}
        {canSpeak() && (
          <SwitchRow
            label="Voz"
            description="Lee en voz alta el producto al que vas."
            checked={prefs.voice}
            onChange={(voice) => prefs.set({ voice })}
          />
        )}
        {canVibrate() && (
          <SwitchRow
            label="Vibración"
            description="Una vibración corta al resolver un producto."
            checked={prefs.vibration}
            onChange={(vibration) => prefs.set({ vibration })}
          />
        )}
        <SwitchRow
          label="Sonido"
          description="Un tic suave al meter al carro."
          checked={prefs.sound}
          onChange={(sound) => prefs.set({ sound })}
        />
        {canBadge() && (
          <SwitchRow
            label="Pendientes en el icono"
            description="El número de productos por comprar, sobre el icono de la app instalada."
            checked={prefs.badge}
            onChange={(on) => void changeBadge(on)}
          />
        )}
        <div className="mt-3">
          <ChoiceGroup
            label="Mano con la que empujas el carro"
            value={prefs.hand}
            options={[
              { value: 'right', label: 'Diestro' },
              { value: 'left', label: 'Zurdo' },
            ]}
            onChange={(hand) => prefs.set({ hand })}
          />
          <p className="mt-2 text-[14px] leading-snug font-semibold text-ink-2">
            Los botones del Modo Objetivo se colocan del lado de tu pulgar y el gesto de deslizar se
            invierte.
          </p>
        </div>
      </Section>

      <Section title="Juego" Icon={Gamepad2}>
        <p className="-mt-2 mb-2 text-[15px] font-semibold text-ink-2">Solo en este dispositivo.</p>
        <SwitchRow
          label="Modo zen"
          description="Sin puntuación, logros, sonidos ni confeti. Solo la lista y la compra."
          checked={prefs.zen}
          onChange={(zen) => prefs.set({ zen })}
        />
        {!prefs.zen && (
          <SwitchRow
            label="Marcador amistoso"
            description="En las compras en equipo, quién ha metido más productos al carro."
            checked={prefs.scoreboard}
            onChange={(scoreboard) => prefs.set({ scoreboard })}
          />
        )}
      </Section>

      <Section title="Hogar" Icon={House}>
        <TextField
          label="Nombre del hogar"
          value={homeName}
          onChange={setHomeDraft}
          onBlur={commitHousehold}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          maxLength={60}
          enterKeyHint="done"
        />

        <ul className="mt-5" aria-label="Miembros del hogar">
          {members.map((m) => (
            <li
              key={m.uid}
              className="flex h-14 items-center gap-3 border-t-[1.5px] border-rule first:border-t-0"
            >
              <Avatar name={m.displayName} color={m.color} size={36} />
              <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{m.displayName}</span>
              {m.uid === uid && <span className="text-[14px] font-bold text-ink-2">tú</span>}
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-col gap-3">
          <button type="button" onClick={() => void invite()} className={`${MINOR} w-full`}>
            <Share2 aria-hidden className="size-5" strokeWidth={2.5} />
            Invitar a alguien
          </button>
          <button type="button" onClick={() => void copyLink()} className={`${MINOR} w-full`}>
            <Copy aria-hidden className="size-5" strokeWidth={2.5} />
            Copiar enlace de invitación
          </button>
          <p className="text-[14px] leading-snug font-semibold text-ink-2">
            Los enlaces de invitación valen 7 días.
          </p>
        </div>

        <div className="mt-6 border-t-[1.5px] border-rule pt-5">
          {members.length <= 1 ? (
            <p className="text-[15px] leading-snug font-semibold text-ink-2">
              Eres la única persona de este hogar, así que no puedes salir. Invita a alguien antes
              o, si ya no lo necesitas, simplemente deja de usarlo.
            </p>
          ) : leaving === 'idle' ? (
            <button
              type="button"
              onClick={() => setLeaving('confirm')}
              className={`${MINOR} w-full text-missing-ink`}
            >
              <LogOut aria-hidden className="size-5" strokeWidth={2.5} />
              Salir del hogar
            </button>
          ) : (
            <div
              role="group"
              aria-label="Confirmar salida del hogar"
              className="flex flex-col gap-3"
            >
              <p className="text-[16px] leading-snug font-bold">
                ¿Salir de «{household.name}»? Dejarás de ver su lista. Lo que añadiste se queda ahí
                y podrás volver con una invitación nueva.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={leaving === 'busy'}
                  onClick={() => setLeaving('idle')}
                  className={`${MINOR} min-w-0! flex-1`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={leaving === 'busy'}
                  onClick={() => void leave()}
                  className={`${MINOR} min-w-0! flex-1 border-missing-ink text-missing-ink`}
                >
                  Sí, salir
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section title="Cuenta" Icon={CircleUser}>
        {account ? (
          <p className="text-[16px] leading-snug font-semibold">
            Vinculada con Google
            {account.email ? (
              <>
                {' '}
                · <b className="font-extrabold">{account.email}</b>
              </>
            ) : null}
            . Si cambias de móvil, entra con ella y tu hogar vuelve.
          </p>
        ) : (
          <>
            <p className="mb-3 text-[15px] leading-snug font-semibold text-ink-2">
              Ahora mismo tu acceso vive solo en este móvil: si lo pierdes o borras los datos de la
              app, perderías el acceso al hogar. Vincular Google es opcional y no cambia nada más.
            </p>
            <button
              type="button"
              disabled={linking}
              onClick={() => void connectGoogle()}
              className={`${MINOR} w-full`}
            >
              {linking ? 'Conectando…' : 'Vincular con Google'}
            </button>
          </>
        )}
      </Section>

      <Section title="Tus datos" Icon={Database}>
        <p className="-mt-2 mb-4 text-[15px] leading-snug font-semibold text-ink-2">
          La copia incluye tiendas, productos, precios, plantillas y compras. No incluye la lista de
          ahora ni a las personas.
        </p>
        <div className="flex flex-col gap-3">
          <button type="button" onClick={exportBackup} className={`${MINOR} w-full`}>
            <Download aria-hidden className="size-5" strokeWidth={2.5} />
            Descargar copia
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={`${MINOR} w-full`}
          >
            <Upload aria-hidden className="size-5" strokeWidth={2.5} />
            Importar copia
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            aria-label="Archivo de copia de seguridad"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              void chooseFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        {pendingImport && (
          <div
            role="group"
            aria-label="Confirmar la importación"
            className="mt-4 flex flex-col gap-3"
          >
            <p className="text-[16px] leading-snug font-bold">
              Esta copia trae {countLabel(pendingImport.products.length, 'producto', 'productos')},{' '}
              {countLabel(pendingImport.stores.length, 'tienda', 'tiendas')},{' '}
              {countLabel(pendingImport.templates.length, 'plantilla', 'plantillas')} y{' '}
              {countLabel(pendingImport.trips.length, 'compra', 'compras')}. Las tiendas y productos
              con el mismo nombre se sobrescriben; las compras que ya tienes se respetan.
            </p>
            <div className="flex gap-3">
              <button
                ref={cancelImport}
                type="button"
                disabled={importing}
                onClick={() => setPendingImport(null)}
                className={`${MINOR} min-w-0! flex-1`}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void confirmImport()}
                className={`${MINOR} min-w-0! flex-1`}
              >
                {importing ? 'Importando…' : 'Importar'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 border-t-[1.5px] border-rule pt-5">
          {erasing === 'idle' ? (
            <button
              type="button"
              onClick={() => setErasing('confirm')}
              className={`${MINOR} w-full text-missing-ink`}
            >
              <Trash2 aria-hidden className="size-5" strokeWidth={2.5} />
              Borrar mis datos
            </button>
          ) : (
            <div role="group" aria-label="Confirmar el borrado" className="flex flex-col gap-3">
              <p className="text-[16px] leading-snug font-bold">
                {members.length <= 1
                  ? `Se borrará «${household.name}» entero (lista, historial, tiendas y plantillas) y tu cuenta. No se puede deshacer. Antes puedes descargar una copia.`
                  : `Saldrás de «${household.name}» y se borrará tu cuenta. El hogar sigue para los demás. No se puede deshacer.`}
              </p>
              <div className="flex gap-3">
                <button
                  ref={cancelErase}
                  type="button"
                  disabled={erasing === 'busy'}
                  onClick={() => setErasing('idle')}
                  className={`${MINOR} min-w-0! flex-1`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={erasing === 'busy'}
                  onClick={() => void eraseEverything()}
                  className={`${MINOR} min-w-0! flex-1 border-missing-ink text-missing-ink`}
                >
                  {erasing === 'busy' ? 'Borrando…' : 'Sí, borrar todo'}
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>
    </div>
  )
}
