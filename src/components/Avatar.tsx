import { initialOf } from '../domain/members'

interface AvatarProps {
  name: string
  color: string
  /** Side in px. */
  size?: number
}

/**
 * Who is who: the member's color with their initial. Decorative: the name
 * is always written next to it, so it does not depend on color.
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
