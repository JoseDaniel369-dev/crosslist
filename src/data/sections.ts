/**
 * Secciones del supermercado en el orden de recorrido por defecto
 * (súper típico en España: Mercadona, Lidl/Aldi, Carrefour/Alcampo/Eroski).
 * Cada tienda puede reordenarlas. Los congelados van casi al final para que
 * no se descongelen en el carro. `short` es la etiqueta corta del panel.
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

/** El id de sección si es válido; cualquier otra cosa cae en «Otros». */
export function sectionOrOther(value: unknown): SectionId {
  return typeof value === 'string' && byId.has(value as SectionId) ? (value as SectionId) : 'otros'
}

/** Número de recorrido de la sección en el orden por defecto: «01», «02»… */
export function sectionCode(id: SectionId): string {
  const i = SECTIONS.findIndex((s) => s.id === id)
  return String((i < 0 ? SECTIONS.length - 1 : i) + 1).padStart(2, '0')
}
