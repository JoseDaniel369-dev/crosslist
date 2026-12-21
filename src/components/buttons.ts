/**
 * Botones del sistema (ver DESIGN.md → Components → Buttons). Son clases y no
 * un componente porque se usan tanto en `<button>` como en `<Link>`.
 */

/** Acción principal: amarillo de panel, 68 px, a todo el ancho. */
export const PRIMARY =
  'flex h-[68px] w-full items-center justify-center gap-2.5 rounded-[18px] bg-signal text-[24px] font-extrabold text-on-signal press disabled:opacity-40'

/** Secundario de la zona del pulgar: 56 px, borde de contorno. */
export const MINOR =
  'flex h-14 min-w-[124px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-outline px-5 text-[17px] font-extrabold press disabled:opacity-40'

/** Zona del pulgar: pegada abajo, con el fondo del vestíbulo, respetando la zona segura. */
export const THUMB_ZONE =
  'sticky bottom-0 -mx-4 bg-concourse px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]'

/** Botón cuadrado de 56 px de la cabecera (volver). */
export const BACK_BUTTON =
  '-ml-3.5 grid size-14 shrink-0 place-items-center rounded-xl transition-colors duration-150 ease-out active:bg-concourse-2'

/**
 * Zona del pulgar de las pantallas con barra de navegación: se queda pegada
 * justo encima de ella (la barra mide 56 px + 1 px de borde + zona segura).
 */
export const THUMB_ZONE_ABOVE_NAV =
  'sticky bottom-[calc(57px+env(safe-area-inset-bottom))] -mx-4 bg-concourse px-4 py-3'

/** Loseta de acción secundaria: icono sobre el texto, 56 px, para rejillas de 2 columnas. */
export const TILE =
  'press flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-outline px-2 text-[15px] leading-none font-extrabold disabled:opacity-40'
