import { createInvite } from '../api/households'
import { isInviteReusable } from '../domain/invites'

const key = (hid: string) => `crosslist.invite.${hid}`
const keyAt = (hid: string) => `crosslist.inviteAt.${hid}`

/**
 * Household invite code. The last one created on this
 * device is reused while it is still valid, so the invites database does not fill up
 * on every tap; after that time a new one is created.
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
    // No storage: a new invite is created.
  }
  const code = createInvite(hid, uid, householdName, inviterName)
  try {
    localStorage.setItem(key(hid), code)
    localStorage.setItem(keyAt(hid), String(Date.now()))
  } catch {
    // Nothing to do: the invite is already created.
  }
  return code
}
