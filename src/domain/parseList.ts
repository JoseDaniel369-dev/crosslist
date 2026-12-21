/**
 * Pasted text (WhatsApp, notes, etc.) → products with quantity and unit.
 *
 * Quantity and unit convention (the same as the sample list):
 * - `qty` is the number of units ("2 leches" → 2). `null` means one.
 * - `unit` is free text to display: "1 kg", "1,5 L", "docena", "media docena".
 *   A weight or volume does not multiply the price, which is why it is not in `qty`.
 */
import { normalizeName } from './normalize'

export interface ParsedItem {
  name: string
  qty: number | null
  unit: string | null
}

const NUMEROS_EN_PALABRAS: Record<string, string> = {
  un: '1',
  una: '1',
  uno: '1',
  dos: '2',
  tres: '3',
  cuatro: '4',
  cinco: '5',
  seis: '6',
  siete: '7',
  ocho: '8',
  nueve: '9',
  diez: '10',
  once: '11',
  doce: '12',
}

const PALABRAS_NUMERO = 'un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce'
const MEDIDA = 'kilogramos?|kilos?|kgs?|gramos?|grs?|g|litros?|lts?|l|ml|cl'
const NO_LETRA = '(?![\\p{L}\\d])'

const MAX_CANTIDAD = 99

// Prefixes and lines that are not products.
const PREFIJO_WHATSAPP =
  /^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s?[ap]\.?\s?m\.?)?\]?\s*(?:-\s*)?[^:\n]{1,40}:\s+/iu
const LINEA_DE_SISTEMA =
  /multimedia omitido|mensaje eliminado|se elimin[oó] este mensaje|cifrado de extremo a extremo/iu
const TITULO_DE_LISTA = /^(?:la\s+)?(?:lista(?:\s+de(?:\s+la)?)?\s+)?compra$/iu

// Bullets, checkboxes and numbering at the start of the line.
const CASILLA = /^\[[\sxX✓✔]?\]\s*/u
const VINETA = /^[\s•·▪◦■□☐☑✔✓✅*+>#~_-]+/u
const NUMERACION = /^\d{1,3}\s*[.)]\s+|^\d{1,3}\s+[-–—:]\s+/u

// Quantities at the start of the text.
const INICIO_DOCENA = new RegExp(
  `^(?:(\\d{1,2}|${PALABRAS_NUMERO})\\s+)?(media\\s+)?docenas?${NO_LETRA}\\s*(?:de\\s+)?`,
  'iu',
)
const INICIO_MEDIO = new RegExp(`^medio\\s+(kilo|litro)s?${NO_LETRA}\\s*(?:de\\s+)?`, 'iu')
const INICIO_MEDIDA = new RegExp(
  `^(\\d+(?:[.,]\\d+)?|${PALABRAS_NUMERO})\\s*(${MEDIDA})${NO_LETRA}\\.?\\s*(?:de\\s+)?`,
  'iu',
)
const INICIO_POR = /^(\d{1,2})\s*[x×]\s*(?![\p{L}\d])|^[x×]\s*(\d{1,2})(?![\p{L}\d])\s+/iu
const INICIO_CANTIDAD = new RegExp(
  `^(\\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\\s+(?=\\S)`,
  'iu',
)
const INICIO_ARTICULO = /^un[oa]?\s+(?=\S)/iu

// Quantities at the end of the text.
const FINAL_MEDIDA = new RegExp(
  `(?<![\\p{L}\\d.,])(\\d+(?:[.,]\\d+)?)\\s*(${MEDIDA})${NO_LETRA}\\.?\\s*$`,
  'iu',
)
const FINAL_POR =
  /(?<![\p{L}\d])\(?\s*(?:x\s*(\d{1,2})|(\d{1,2})\s*x|(\d{1,2})\s*(?:uds?|unidades?))\s*\)?\s*$/iu

interface Extraccion {
  rest: string
  qty: number | null
  unit: string | null
}

function medidaCanonica(medida: string): string {
  const m = medida.toLowerCase()
  if (m.startsWith('k')) return 'kg'
  if (m === 'ml' || m === 'cl') return m
  if (m.startsWith('g')) return 'g'
  return 'L'
}

function numeroEnTexto(token: string): string {
  return NUMEROS_EN_PALABRAS[token.toLowerCase()] ?? token
}

function limpiarCantidad(valor: string | undefined): number | null {
  if (valor === undefined) return null
  const n = Number(numeroEnTexto(valor))
  return Number.isInteger(n) && n >= 2 && n <= MAX_CANTIDAD ? n : null
}

/** Removes the quantity or unit that opens the line. */
function extraerInicio(texto: string): Extraccion {
  let m = INICIO_DOCENA.exec(texto)
  if (m) {
    const media = m[2] !== undefined
    return {
      rest: texto.slice(m[0].length),
      qty: media ? null : limpiarCantidad(m[1]),
      unit: media ? 'media docena' : 'docena',
    }
  }

  m = INICIO_MEDIO.exec(texto)
  if (m) {
    return { rest: texto.slice(m[0].length), qty: null, unit: `medio ${m[1]!.toLowerCase()}` }
  }

  m = INICIO_MEDIDA.exec(texto)
  if (m) {
    const unit = `${numeroEnTexto(m[1]!)} ${medidaCanonica(m[2]!)}`
    return { rest: texto.slice(m[0].length), qty: null, unit }
  }

  m = INICIO_POR.exec(texto)
  if (m) {
    return { rest: texto.slice(m[0].length), qty: limpiarCantidad(m[1] ?? m[2]), unit: null }
  }

  m = INICIO_CANTIDAD.exec(texto)
  if (m) {
    return { rest: texto.slice(m[0].length), qty: limpiarCantidad(m[1]), unit: null }
  }

  m = INICIO_ARTICULO.exec(texto)
  if (m) return { rest: texto.slice(m[0].length), qty: null, unit: null }

  return { rest: texto, qty: null, unit: null }
}

/** Removes the quantity or unit that closes the line ("Leche x2", "Tomates 1kg"). */
function extraerFinal(texto: string, previo: Extraccion): Extraccion {
  let { rest, qty, unit } = previo
  for (let pasada = 0; pasada < 3; pasada++) {
    const medida = FINAL_MEDIDA.exec(rest)
    if (medida && unit === null) {
      unit = `${medida[1]} ${medidaCanonica(medida[2]!)}`
      rest = rest.slice(0, medida.index)
      continue
    }
    const por = FINAL_POR.exec(rest)
    if (por && qty === null) {
      qty = limpiarCantidad(por[1] ?? por[2] ?? por[3])
      rest = rest.slice(0, por.index)
      continue
    }
    break
  }
  return { rest: rest || texto, qty, unit }
}

function quitarEmojis(texto: string): string {
  return texto
    .replace(/(\d)\ufe0f?\u20e3/gu, '$1. ')
    .replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\u20e3/gu, ' ')
}

/** Removes bullets, checkboxes and numbering, also when they come chained. */
function quitarAdornos(linea: string): string {
  let actual = linea
  for (let i = 0; i < 4; i++) {
    const siguiente = actual
      .replace(CASILLA, '')
      .replace(VINETA, '')
      .replace(NUMERACION, '')
      .trimStart()
    if (siguiente === actual) break
    actual = siguiente
  }
  return actual
}

function recortarNombre(texto: string): string {
  return texto
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.\-–—]+|[\s,;:.\-–—]+$/gu, '')
    .replace(/^de\s+/i, '')
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1)
}

/** Splits a line into products by commas and semicolons (not by the comma in "1,5"). */
function separarProductos(linea: string): string[] {
  return linea.split(/;|,(?!\d)|(?<!\d),/u)
}

function parseEntrada(entrada: string): ParsedItem | null {
  const texto = quitarAdornos(quitarEmojis(entrada)).replace(/\s+/g, ' ').trim()
  if (!texto) return null

  const { rest, qty, unit } = extraerFinal(texto, extraerInicio(texto))
  const name = capitalizar(recortarNombre(rest))
  if (!/\p{L}/u.test(name)) return null
  return { name, qty, unit }
}

/** Merges repeated items: same thing and same unit add up quantities. */
function unirRepetidos(items: ParsedItem[]): ParsedItem[] {
  const porClave = new Map<string, ParsedItem>()
  for (const item of items) {
    const clave = `${normalizeName(item.name)}|${item.unit ?? ''}`
    const existente = porClave.get(clave)
    if (!existente) {
      porClave.set(clave, { ...item })
      continue
    }
    existente.qty = Math.min((existente.qty ?? 1) + (item.qty ?? 1), MAX_CANTIDAD)
  }
  return [...porClave.values()]
}

export function parseList(text: string): ParsedItem[] {
  const items: ParsedItem[] = []
  const lineas = text.replace(/[\u200e\u200f\u202a-\u202e]/gu, '').split(/\r?\n/)

  for (const bruta of lineas) {
    if (LINEA_DE_SISTEMA.test(bruta)) continue
    const linea = quitarAdornos(quitarEmojis(bruta.replace(PREFIJO_WHATSAPP, ''))).trim()
    if (!linea || linea.endsWith(':') || TITULO_DE_LISTA.test(linea)) continue

    for (const entrada of separarProductos(linea)) {
      const item = parseEntrada(entrada)
      if (item) items.push(item)
    }
  }
  return unirRepetidos(items)
}
