import { useEffect } from 'react'
import { canKeepAwake } from './device'

/**
 * Mantiene la pantalla encendida mientras `active`. El navegador suelta el
 * bloqueo al ocultarse la pestaña, así que se vuelve a pedir al regresar.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !canKeepAwake()) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    async function acquire() {
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) void lock.release()
        else sentinel = lock
      } catch {
        // Denegado (poca batería, pestaña oculta…): la compra sigue igual.
      }
    }
    function onVisible() {
      if (document.visibilityState === 'visible') void acquire()
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release()
    }
  }, [active])
}
