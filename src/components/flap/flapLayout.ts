/**
 * Split-flap board layout, like a real departures board:
 * - always 2 rows and a fixed flap height, so the letter never changes size between products;
 * - the number of columns goes in steps (8, 10, 12, 14) so the grid barely changes;
 * - the name breaks at the space that balances both rows ("PLÁTANOS / DE CANARIAS").
 */

export interface FlapBox {
  width: number
  height: number
  /** Horizontal gap between flaps. */
  gap: number
  /** Vertical gap between the two rows. */
  rowGap: number
  /** Maximum height of a flap. */
  maxTileH: number
  /** Column steps; if a name does not fit in the last one, as many as needed are used. */
  colSteps: readonly number[]
}

export interface FlapPlan {
  /** The 2 rows, already padded with spaces up to `cols` (blank flaps). */
  rows: [string, string]
  cols: number
  tileW: number
  tileH: number
  /** Font size: fixed except for extremely long names, where the flap is very narrow. */
  fontSize: number
}

export const DEFAULT_FLAP_BOX: FlapBox = {
  width: 326,
  height: 124,
  gap: 4,
  rowGap: 6,
  maxTileH: 58,
  colSteps: [8, 10, 12, 14],
}

/** Font size / flap height ratio (the mockup's: 48 px in 58 px). */
const FONT_PER_TILE_H = 0.82
/** A Sofia Sans Extra Condensed 800 letter fits comfortably in a width of ~0.54 em. */
const FONT_PER_TILE_W = 1.85

export function toFlapText(text: string): string {
  return text.toLocaleUpperCase('es-ES').replace(/\s+/g, ' ').trim()
}

/** Spreads the text over 1 or 2 rows minimizing the longest row. Huge words are split. */
export function splitInTwo(text: string): string[] {
  const t = toFlapText(text)
  if (!t) return []
  const words = t.split(' ')
  if (words.length === 1) {
    if (t.length <= 8) return [t]
    const half = Math.ceil(t.length / 2)
    return [t.slice(0, half), t.slice(half)]
  }
  let best: string[] = [t]
  let bestMax = t.length
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const max = Math.max(a.length, b.length)
    // On a tie, the second row is the longer one: "PLÁTANOS / DE CANARIAS".
    if (max < bestMax || (max === bestMax && b.length >= a.length && best.length === 2)) {
      best = [a, b]
      bestMax = max
    }
  }
  return best
}

function stepFor(needed: number, steps: readonly number[]): number {
  return steps.find((s) => s >= needed) ?? needed
}

export function planFlaps(text: string, box: FlapBox = DEFAULT_FLAP_BOX): FlapPlan {
  const one = toFlapText(text)
  const two = splitInTwo(text)
  // One row if it fits in the same step as two (it reads more naturally); otherwise, two rows.
  const oneStep = stepFor(one.length, box.colSteps)
  const twoStep = stepFor(Math.max(0, ...two.map((r) => r.length)), box.colSteps)
  const lines = one && oneStep <= twoStep ? [one] : two
  const cols = Math.max(box.colSteps[0], one && oneStep <= twoStep ? oneStep : twoStep)

  const tileW = (box.width - (cols - 1) * box.gap) / cols
  const tileH = Math.min(box.maxTileH, (box.height - box.rowGap) / 2)
  const fontSize = Math.min(tileH * FONT_PER_TILE_H, tileW * FONT_PER_TILE_W)
  const rows = [0, 1].map((i) => (lines[i] ?? '').padEnd(cols, ' ')) as [string, string]

  return { rows, cols, tileW, tileH, fontSize }
}
