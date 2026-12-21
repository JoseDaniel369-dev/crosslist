/** Sharing text and links: the phone's native sheet or, if there is none, the clipboard. */

export function inviteUrl(origin: string, code: string): string {
  return `${origin.replace(/\/$/, '')}/unirse/${code}`
}

export function inviteMessage(inviterName: string, householdName: string): string {
  return `${inviterName} te invita a «${householdName}» en CrossList para compartir la lista de la compra en tiempo real.`
}

export interface SharePayload {
  title?: string
  text: string
  url?: string
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/** Text copied when there is no share sheet: the message and, below it, the link. */
export function plainShareText({ text, url }: SharePayload): string {
  return url ? `${text}\n${url}` : text
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Opens the system share sheet; if there is none, copies the text. */
export async function shareOrCopy(payload: SharePayload): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(payload)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Any other failure of the native sheet: try copying.
    }
  }
  return (await copyText(plainShareText(payload))) ? 'copied' : 'failed'
}
