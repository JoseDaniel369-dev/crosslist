import { describe, expect, it } from 'vitest'
import { foldText, normalizeName, singularize } from './normalize'

describe('foldText', () => {
  it('lower-cases and removes accents, but keeps the ñ', () => {
    expect(foldText('JAMÓN Cocido')).toBe('jamon cocido')
    expect(foldText('Piña')).toBe('piña')
    expect(foldText('Pingüino')).toBe('pinguino')
  })
})

describe('singularize', () => {
  it.each([
    ['tomates', 'tomate'],
    ['huevos', 'huevo'],
    ['limones', 'limon'],
    ['yogures', 'yogur'],
    ['cereales', 'cereal'],
    ['coles', 'col'],
    ['sales', 'sal'],
    ['nueces', 'nuez'],
    ['arroces', 'arroz'],
    ['leches', 'leche'],
    ['aceites', 'aceite'],
    ['kiwis', 'kiwi'],
    ['pures', 'pure'],
    ['legumbres', 'legumbre'],
    ['carnes', 'carne'],
    ['desechables', 'desechable'],
    ['paisajes', 'paisaje'],
    ['cables', 'cable'],
    ['ciudades', 'ciudad'],
    ['papeles', 'papel'],
  ])('%s → %s', (plural, singular) => {
    expect(singularize(plural)).toBe(singular)
  })

  it.each(['pan', 'arroz', 'gas', 'anis', 'lavavajillas', 'ananas', 'cuscus', 'sal'])(
    'deja %s como está',
    (palabra) => {
      expect(singularize(palabra)).toBe(palabra)
    },
  )
})

describe('normalizeName', () => {
  it('lower case, no accents and singular', () => {
    expect(normalizeName('Plátanos de Canarias')).toBe('platano de canaria')
    expect(normalizeName('  Jamón   cocido ')).toBe('jamon cocido')
    expect(normalizeName('Garbanzos')).toBe('garbanzo')
  })

  it('"tomates" and "tomate" are the same product', () => {
    expect(normalizeName('Tomates')).toBe(normalizeName('tomate'))
  })

  it('removes quantities and their units', () => {
    expect(normalizeName('Tomates 1 kg')).toBe('tomate')
    expect(normalizeName('Tomates 1kg')).toBe('tomate')
    expect(normalizeName('Leche entera 1,5 L')).toBe('leche entera')
    expect(normalizeName('2x Yogur griego')).toBe('yogur griego')
    expect(normalizeName('Aguacates x2')).toBe('aguacate')
    expect(normalizeName('Leche 0%')).toBe('leche')
    expect(normalizeName('Pan 500 g')).toBe('pan')
  })

  it('removes punctuation', () => {
    expect(normalizeName('¡Leche!')).toBe('leche')
    expect(normalizeName('pan, queso.')).toBe('pan queso')
  })

  it('does not mix up piña and pina', () => {
    expect(normalizeName('Piña')).toBe('piña')
  })

  it('keeps numbers that are part of the name', () => {
    expect(normalizeName('7up')).toBe('7up')
  })

  it('an empty text or one made only of quantities gives an empty string', () => {
    expect(normalizeName('')).toBe('')
    expect(normalizeName('2 kg')).toBe('')
  })
})
