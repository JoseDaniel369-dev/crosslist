/** Ficha de miembro: color por defecto, inicial y validación del nombre. */
import { MEMBER_COLORS } from '../data/memberColors'

export const MAX_NAME_LENGTH = 30

/** Primer color de la paleta que nadie del hogar usa todavía (o el primero si ya se usan todos). */
export function nextColor(taken: readonly string[]): string {
  const used = new Set(taken.map((c) => c.toLowerCase()))
  return (MEMBER_COLORS.find((c) => !used.has(c.value)) ?? MEMBER_COLORS[0]).value
}

/** Inicial en mayúscula para el avatar ("ana" → "A"); "?" si no hay nombre. */
export function initialOf(name: string): string {
  const letter = [...name.trim()].find((ch) => /\p{L}|\p{N}/u.test(ch))
  return letter ? letter.toLocaleUpperCase('es') : '?'
}

/** Nombre limpio (sin espacios de más) o `null` si está vacío. */
export function cleanName(name: string, max = MAX_NAME_LENGTH): string | null {
  const trimmed = name.replace(/\s+/g, ' ').trim().slice(0, max).trim()
  return trimmed || null
}
