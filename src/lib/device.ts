/** What this device supports. Everything is checked before offering or using it. */

export const canVibrate = (): boolean => typeof navigator !== 'undefined' && 'vibrate' in navigator
export const canSpeak = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window
export const canKeepAwake = (): boolean =>
  typeof navigator !== 'undefined' && 'wakeLock' in navigator
export const canBadge = (): boolean =>
  typeof navigator !== 'undefined' && 'setAppBadge' in navigator
