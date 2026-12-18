/**
 * Normalización de nombres de producto: minúsculas, sin tildes ni cantidades
 * y en singular básico. Es la clave con la que se agrupa y se aprende
 * ("Tomates 1 kg" y "tomate" son el mismo producto).
 */

const ENYE = '\u0001'

/** Palabras que ya son singulares (o invariables) aunque terminen en "s". */
const INVARIABLE = new Set([
  'gas',
  'mas',
  'anis',
  'ananas',
  'cuscus',
  'tenis',
  'pais',
  'lunes',
  'martes',
  'paraguas',
  'lavavajillas',
  'abrelatas',
  'sacacorchos',
  'cascanueces',
])

/** Plurales que la regla general singulariza mal. */
const EXCEPCIONES: Record<string, string> = {
  pures: 'pure',
}

/** Palabras que indican la unidad de una cantidad escrita aparte ("1,5 l"). */
const UNIDADES = new Set(['kg', 'kgs', 'g', 'gr', 'grs', 'l', 'lt', 'lts', 'ml', 'cl', 'ud', 'uds'])

/** "2", "1.5", "x2", "2x", "0%" */
const ES_NUMERO = /^x?\d+(?:\.\d+)?(?:x|%)?$/
/** "1kg", "500g", "1.5l" */
const ES_NUMERO_CON_UNIDAD = /^\d+(?:\.\d+)?([a-z]+)$/

/** Minúsculas y sin tildes, pero conservando la «ñ» ("piña" no es "pina"). */
export function foldText(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .replace(/ñ/g, ENYE)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll(ENYE, 'ñ')
}

/** Singular básico del español para una palabra ya sin tildes. */
export function singularize(word: string): string {
  if (word.length <= 3 || !word.endsWith('s') || INVARIABLE.has(word)) return word
  const excepcion = EXCEPCIONES[word]
  if (excepcion) return excepcion
  if (word.length > 4 && word.endsWith('ces')) return `${word.slice(0, -3)}z` // nueces → nuez
  // Con vocal delante: limones → limon, pero legumbres → legumbre y carnes → carne.
  if (word.length > 4 && /[aeiou][nrld]es$/.test(word)) return word.slice(0, -2)
  if (/[aeiou]s$/.test(word)) return word.slice(0, -1) // tomates → tomate
  return word
}

function esCantidad(token: string): boolean {
  if (ES_NUMERO.test(token)) return true
  const conUnidad = ES_NUMERO_CON_UNIDAD.exec(token)
  return conUnidad !== null && UNIDADES.has(conUnidad[1]!)
}

export function normalizeName(name: string): string {
  const tokens = foldText(name)
    .replace(/(\d)[.,](\d)/g, '$1.$2')
    .split(/[^\p{L}\p{N}.%]+/u)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean)

  const palabras: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!
    if (esCantidad(token)) {
      // "1,5 l": la unidad suelta que sigue a un número también es cantidad.
      if (/^\d/.test(token) && UNIDADES.has(tokens[i + 1] ?? '')) i++
      continue
    }
    palabras.push(singularize(token))
  }
  return palabras.join(' ')
}
