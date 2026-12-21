import { RollingText } from './RollingText'

interface BoardPlateProps {
  /** Texto de la placa; se muestra en mayúsculas, como en el panel de salidas. */
  title: string
  /** Cifra o valor a la derecha (rueda al cambiar). Decorativo: la pantalla ya lo dice con texto. */
  value?: string
  /** Si la placa es el `h1` de la pantalla. Si no, es un grupo con nombre accesible. */
  asHeading?: boolean
  /** Nombre accesible cuando no es encabezado («3 productos por comprar»). */
  label?: string
}

const TITLE =
  'min-w-0 truncate font-flap text-[32px] leading-none font-extrabold tracking-[0.02em] uppercase'

/**
 * Placa de cabecera de pantalla: una sola línea sobre el fondo del panel. No es
 * el panel del objetivo (sin paletas ni dos filas): solo lleva el lenguaje del
 * panel al resto de pantallas. Alto fijo, así que no mueve nada al cambiar.
 */
export function BoardPlate({ title, value, asHeading = false, label }: BoardPlateProps) {
  return (
    <div
      role={asHeading ? undefined : 'group'}
      aria-label={asHeading ? undefined : (label ?? title)}
      className="flex h-14 items-center justify-between gap-3 rounded-[22px] bg-board px-5 text-flap-ink"
    >
      {asHeading ? (
        <h1 className={TITLE}>{title}</h1>
      ) : (
        <p aria-hidden="true" className={TITLE}>
          {title}
        </p>
      )}
      {value && (
        <p
          aria-hidden="true"
          className="shrink-0 font-flap text-[30px] leading-none font-extrabold text-board-ink-2 uppercase"
        >
          <RollingText value={value} />
        </p>
      )}
    </div>
  )
}
