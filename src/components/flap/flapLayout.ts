/**
 * Maquetación del panel de paletas, como un panel de salidas real:
 * - siempre 2 filas y alto de paleta fijo, así que la letra no cambia de tamaño entre productos;
 * - el número de columnas va por escalones (8, 10, 12, 14) para que la rejilla casi no cambie;
 * - el nombre se corta por el espacio que equilibra las dos filas ("PLÁTANOS / DE CANARIAS").
 */

export interface FlapBox {
  width: number
  height: number
  /** Separación horizontal entre paletas. */
  gap: number
  /** Separación vertical entre las dos filas. */
  rowGap: number
  /** Alto máximo de una paleta. */
  maxTileH: number
  /** Escalones de columnas; si un nombre no cabe en el último, se usan las que hagan falta. */
  colSteps: readonly number[]
}

export interface FlapPlan {
  /** Las 2 filas, ya rellenas con espacios hasta `cols` (paletas en blanco). */
  rows: [string, string]
  cols: number
  tileW: number
  tileH: number
  /** Cuerpo de letra: fijo salvo en nombres larguísimos, donde la paleta es muy estrecha. */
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

/** Relación cuerpo / alto de paleta (la del boceto: 48 px en 58 px). */
const FONT_PER_TILE_H = 0.82
/** Una letra de Sofia Sans Extra Condensed 800 cabe holgada en un ancho de ~0,54 em. */
const FONT_PER_TILE_W = 1.85

export function toFlapText(text: string): string {
  return text.toLocaleUpperCase('es-ES').replace(/\s+/g, ' ').trim()
}

/** Reparte el texto en 1 o 2 filas minimizando la fila más larga. Las palabras enormes se parten. */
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
    // En empate, la segunda fila más larga: "PLÁTANOS / DE CANARIAS".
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
  // Una fila si cabe en el mismo escalón que dos (se lee más natural); si no, dos filas.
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
