/**
 * Product name normalization: lower case, no accents or quantities
 * and a basic singular. It is the key used to group and to learn
 * ("Tomates 1 kg" and "tomate" are the same product).
 */

const ENYE = '\u0001'

/** Words that are already singular (or invariable) even though they end in "s". */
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

/** Plurals the general rule singularizes wrongly. */
const EXCEPCIONES: Record<string, string> = {
  pures: 'pure',
}

/** Words that give the unit of a quantity written separately ("1,5 l"). */
const UNIDADES = new Set(['kg', 'kgs', 'g', 'gr', 'grs', 'l', 'lt', 'lts', 'ml', 'cl', 'ud', 'uds'])

/** "2", "1.5", "x2", "2x", "0%" */
const ES_NUMERO = /^x?\d+(?:\.\d+)?(?:x|%)?$/
/** "1kg", "500g", "1.5l" */
const ES_NUMERO_CON_UNIDAD = /^\d+(?:\.\d+)?([a-z]+)$/

/** Lower case and no accents, but keeping the «ñ» ("piña" is not "pina"). */
export function foldText(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .replace(/ñ/g, ENYE)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll(ENYE, 'ñ')
}

/** Basic Spanish singular for a word that has no accents anymore. */
export function singularize(word: string): string {
  if (word.length <= 3 || !word.endsWith('s') || INVARIABLE.has(word)) return word
  const excepcion = EXCEPCIONES[word]
  if (excepcion) return excepcion
  if (word.length > 4 && word.endsWith('ces')) return `${word.slice(0, -3)}z` // nueces → nuez
  // With a vowel before it: limones → limon, but legumbres → legumbre and carnes → carne.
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
      // "1,5 l": a loose unit that follows a number is also a quantity.
      if (/^\d/.test(token) && UNIDADES.has(tokens[i + 1] ?? '')) i++
      continue
    }
    palabras.push(singularize(token))
  }
  return palabras.join(' ')
}
