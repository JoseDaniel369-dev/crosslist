/**
 * Number of pending products on the installed app's icon (Badging API). Where the device does not
 * support it, it does nothing; on iPhone it needs the installed PWA and notification permission.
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
  // Without permission or outside the installed app the browser rejects it: it is not an app error.
  done?.catch(() => undefined)
}

/**
 * Asks for the permission iPhone requires for the icon (Android does not need it). Returns `false` only if
 * the user has denied it.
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
