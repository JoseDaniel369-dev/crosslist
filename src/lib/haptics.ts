/** Short confirmation vibration. It only exists on Android; on iPhone it does nothing. */
export function buzz(ms = 12): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms)
}
