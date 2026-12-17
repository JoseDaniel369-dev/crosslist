/** Vibración corta de confirmación. Solo existe en Android; en iPhone no hace nada. */
export function buzz(ms = 12): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms)
}
