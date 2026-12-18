import { createInvite } from '../api/households'

const key = (hid: string) => `crosslist.invite.${hid}`

/**
 * Código de invitación del hogar. Se reutiliza el último creado en este
 * dispositivo para no llenar la base de invitaciones cada vez que se pulsa.
 */
export function getInviteCode(
  hid: string,
  uid: string,
  householdName: string,
  inviterName: string,
): string {
  try {
    const saved = localStorage.getItem(key(hid))
    if (saved) return saved
  } catch {
    // Sin almacenamiento: se crea una invitación nueva.
  }
  const code = createInvite(hid, uid, householdName, inviterName)
  try {
    localStorage.setItem(key(hid), code)
  } catch {
    // Nada que hacer: la invitación ya está creada.
  }
  return code
}
