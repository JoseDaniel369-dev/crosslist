/**
 * Colores con los que cada miembro del hogar aparece en la lista. Todos dan
 * al menos 4,5:1 con texto blanco (la inicial) y se distinguen entre sí por
 * tono y por luminosidad. Nunca es la única señal: siempre va con la inicial.
 */
export const MEMBER_COLORS = [
  { value: '#c2410c', name: 'Naranja' },
  { value: '#1d4ed8', name: 'Azul' },
  { value: '#047857', name: 'Verde' },
  { value: '#7e22ce', name: 'Morado' },
  { value: '#be123c', name: 'Frambuesa' },
  { value: '#0e7490', name: 'Turquesa' },
  { value: '#a16207', name: 'Mostaza' },
  { value: '#475569', name: 'Pizarra' },
] as const

export type MemberColor = (typeof MEMBER_COLORS)[number]['value']
