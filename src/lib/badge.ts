/**
 * Número de pendientes en el icono de la app instalada (Badging API). Donde el dispositivo no lo
 * admite no hace nada; en iPhone exige la PWA instalada y el permiso de notificaciones.
 */
import { canBadge } from './device'

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>
  clearAppBadge?: () => Promise<void>
}

export function setBadge(count: number): void {
  if (!canBadge()) return
  const nav = navigator as BadgeNavigator
  const done = count > 0 ? nav.setAppBadge?.(count) : nav.clearAppBadge?.()
  // Sin permiso o fuera de la app instalada el navegador lo rechaza: no es un error de la app.
  done?.catch(() => undefined)
}

/**
 * Pide el permiso que iPhone exige para el icono (Android no lo necesita). Devuelve `false` solo si
 * el usuario lo ha denegado.
 */
export async function ensureBadgePermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return true
  if (Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch {
      return true
    }
  }
  return Notification.permission !== 'denied'
}
