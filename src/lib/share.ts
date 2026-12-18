/** Compartir texto y enlaces: hoja nativa del móvil o, si no existe, portapapeles. */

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

/** Texto que se copia cuando no hay hoja de compartir: el mensaje y, debajo, el enlace. */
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

/** Abre la hoja de compartir del sistema; si no existe, copia el texto. */
export async function shareOrCopy(payload: SharePayload): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(payload)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Cualquier otro fallo de la hoja nativa: se intenta copiar.
    }
  }
  return (await copyText(plainShareText(payload))) ? 'copied' : 'failed'
}
