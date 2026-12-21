/** Member profile: default color, initial and name validation. */
import { MEMBER_COLORS } from '../data/memberColors'

export const MAX_NAME_LENGTH = 30

/** First palette color nobody in the household uses yet (or the first one if all are used). */
export function nextColor(taken: readonly string[]): string {
  const used = new Set(taken.map((c) => c.toLowerCase()))
  return (MEMBER_COLORS.find((c) => !used.has(c.value)) ?? MEMBER_COLORS[0]).value
}

/** Upper-case initial for the avatar ("ana" → "A"); "?" if there is no name. */
export function initialOf(name: string): string {
  const letter = [...name.trim()].find((ch) => /\p{L}|\p{N}/u.test(ch))
  return letter ? letter.toLocaleUpperCase('es') : '?'
}

/** Clean name (no extra spaces) or `null` if it is empty. */
export function cleanName(name: string, max = MAX_NAME_LENGTH): string | null {
  const trimmed = name.replace(/\s+/g, ' ').trim().slice(0, max).trim()
  return trimmed || null
}
