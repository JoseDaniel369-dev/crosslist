import { Copy, LogOut, Share2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { renameHousehold, saveMemberProfile } from '../api/households'
import { Avatar } from '../components/Avatar'
import { MINOR } from '../components/buttons'
import { SwitchRow } from '../components/SwitchRow'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { ColorPicker } from '../components/ColorPicker'
import { TextField } from '../components/TextField'
import { cleanName, MAX_NAME_LENGTH } from '../domain/members'
import { canKeepAwake, canSpeak, canVibrate } from '../lib/device'
import { copyText, inviteMessage, inviteUrl, shareOrCopy } from '../lib/share'
import { selectMe, useApp } from '../state/app'
import { getInviteCode } from '../state/invites'
import { usePrefs } from '../state/prefs'
import { leaveCurrentHousehold } from '../state/sync'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t-[1.5px] border-rule py-6 first:border-t-0 first:pt-2">
      <h2 className="mb-4 text-[22px] leading-tight font-extrabold">{title}</h2>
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

  if (!uid || !householdId || !household) return null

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
      <h1 className="sr-only">Ajustes</h1>

      <Section title="Tú">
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

      <Section title="Aspecto">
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

      <Section title="Compra">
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
      </Section>

      <Section title="Hogar">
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
                  className={`${MINOR} min-w-0 flex-1`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={leaving === 'busy'}
                  onClick={() => void leave()}
                  className={`${MINOR} min-w-0 flex-1 border-missing-ink text-missing-ink`}
                >
                  Sí, salir
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>
    </div>
  )
}
