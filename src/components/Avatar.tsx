import { initialOf } from '../domain/members'

interface AvatarProps {
  name: string
  color: string
  /** Lado en px. */
  size?: number
}

/**
 * Quién es quién: el color del miembro con su inicial. Decorativo: el nombre
 * siempre va escrito al lado, así que no depende del color.
 */
export function Avatar({ name, color, size = 36 }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center font-extrabold text-white"
      style={{
        width: size,
        height: size,
        background: color,
        borderRadius: Math.round(size * 0.28),
        fontSize: Math.round(size * 0.5),
        lineHeight: 1,
      }}
    >
      {initialOf(name)}
    </span>
  )
}
