/**
 * Secciones del supermercado en el orden de recorrido por defecto
 * (súper típico en España). Cada tienda puede reordenarlas.
 * Los congelados van casi al final para que no se descongelen en el carro.
 */
export const SECTIONS = [
  { id: 'frutas-verduras', name: 'Frutas y verduras', emoji: '🥬' },
  { id: 'panaderia', name: 'Panadería', emoji: '🥖' },
  { id: 'carne-pescado', name: 'Carne, charcutería y pescado', emoji: '🥩' },
  { id: 'lacteos-huevos', name: 'Lácteos y huevos', emoji: '🥛' },
  { id: 'despensa', name: 'Despensa', emoji: '🥫' },
  { id: 'desayuno-dulces', name: 'Desayuno y dulces', emoji: '🍪' },
  { id: 'bebidas', name: 'Bebidas', emoji: '🧃' },
  { id: 'limpieza', name: 'Limpieza', emoji: '🧽' },
  { id: 'higiene', name: 'Higiene y cuidado personal', emoji: '🧴' },
  { id: 'mascotas-bebe', name: 'Mascotas y bebé', emoji: '🐾' },
  { id: 'congelados', name: 'Congelados', emoji: '🧊' },
  { id: 'otros', name: 'Otros', emoji: '🛒' },
] as const

export type Section = (typeof SECTIONS)[number]
export type SectionId = Section['id']

export const DEFAULT_SECTION_ORDER: readonly SectionId[] = SECTIONS.map((s) => s.id)

const byId = new Map<SectionId, Section>(SECTIONS.map((s) => [s.id, s]))

export function getSection(id: SectionId): Section {
  return byId.get(id) ?? byId.get('otros')!
}
