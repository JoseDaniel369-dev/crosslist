/**
 * Colors each household member appears with on the list. All of them give
 * at least 4.5:1 with white text (the initial) and differ from each other in
 * hue and lightness. It is never the only signal: the initial always goes with it.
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
