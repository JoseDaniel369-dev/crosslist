import { createInvite } from '../api/households'
import { isInviteReusable } from '../domain/invites'

const key = (hid: string) => `crosslist.invite.${hid}`
const keyAt = (hid: string) => `crosslist.inviteAt.${hid}`

/**
 * Código de invitación del hogar. Se reutiliza el último creado en este
 * dispositivo mientras siga vigente, para no llenar la base de invitaciones
 * cada vez que se pulsa; pasado ese tiempo se crea uno nuevo.
 */
export function getInviteCode(
  hid: string,
  uid: string,
  householdName: string,
  inviterName: string,
): string {
  try {
    const saved = localStorage.getItem(key(hid))
    const at = Number(localStorage.getItem(keyAt(hid)))
    if (saved && isInviteReusable(Number.isFinite(at) && at > 0 ? at : null, Date.now())) {
      return saved
    }
  } catch {
    // Sin almacenamiento: se crea una invitación nueva.
  }
  const code = createInvite(hid, uid, householdName, inviterName)
  try {
    localStorage.setItem(key(hid), code)
    localStorage.setItem(keyAt(hid), String(Date.now()))
  } catch {
    // Nada que hacer: la invitación ya está creada.
  }
  return code
}
