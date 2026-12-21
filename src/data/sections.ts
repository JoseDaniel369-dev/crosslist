/**
 * Supermarket sections in the default route order
 * (a typical supermarket in Spain: Mercadona, Lidl/Aldi, Carrefour/Alcampo/Eroski).
 * Each store can reorder them. Frozen food goes almost last so it does
 * not thaw in the cart. `short` is the short label on the board.
 */
export const SECTIONS = [
  { id: 'frutas-verduras', name: 'Frutas y verduras', short: 'Frutas' },
  { id: 'panaderia', name: 'Panadería', short: 'Panadería' },
  { id: 'carne-pescado', name: 'Carne, charcutería y pescado', short: 'Carne' },
  { id: 'lacteos-huevos', name: 'Lácteos y huevos', short: 'Lácteos' },
  { id: 'despensa', name: 'Despensa', short: 'Despensa' },
  { id: 'desayuno-dulces', name: 'Desayuno y dulces', short: 'Desayuno' },
  { id: 'bebidas', name: 'Bebidas', short: 'Bebidas' },
  { id: 'limpieza', name: 'Limpieza', short: 'Limpieza' },
  { id: 'higiene', name: 'Higiene y cuidado personal', short: 'Higiene' },
  { id: 'mascotas-bebe', name: 'Mascotas y bebé', short: 'Mascotas' },
  { id: 'congelados', name: 'Congelados', short: 'Congelados' },
  { id: 'otros', name: 'Otros', short: 'Otros' },
] as const

export type Section = (typeof SECTIONS)[number]
export type SectionId = Section['id']

export const DEFAULT_SECTION_ORDER: readonly SectionId[] = SECTIONS.map((s) => s.id)

const byId = new Map<SectionId, Section>(SECTIONS.map((s) => [s.id, s]))

export function getSection(id: SectionId): Section {
  return byId.get(id) ?? byId.get('otros')!
}

/** The section id if it is valid; anything else falls into «Otros». */
export function sectionOrOther(value: unknown): SectionId {
  return typeof value === 'string' && byId.has(value as SectionId) ? (value as SectionId) : 'otros'
}

/** Route number of the section in the default order: «01», «02»… */
export function sectionCode(id: SectionId): string {
  const i = SECTIONS.findIndex((s) => s.id === id)
  return String((i < 0 ? SECTIONS.length - 1 : i) + 1).padStart(2, '0')
}
