/**
 * Vigencia de las invitaciones. Las reglas de Firestore las aceptan durante 7 días desde que se
 * crean; el cliente reutiliza el último código solo mientras queden al menos 1 día de margen.
 */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const INVITE_REUSE_MS = 6 * 24 * 60 * 60 * 1000

/** ¿Sirve todavía un código creado en `createdAt`? Sin fecha (códigos antiguos) no se reutiliza. */
export function isInviteReusable(createdAt: number | null, now: number): boolean {
  return createdAt !== null && now - createdAt >= 0 && now - createdAt < INVITE_REUSE_MS
}
