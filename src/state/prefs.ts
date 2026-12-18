/**
 * Preferencias de este dispositivo para la compra. Se guardan en localStorage
 * (no viajan con el hogar: cada móvil tiene sus gustos y sus capacidades).
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Theme } from '../lib/theme'

export interface Prefs {
  /** Lee en voz alta el objetivo. */
  voice: boolean
  /** Vibración corta al resolver un producto (solo Android). */
  vibration: boolean
  /** Un tic suave al meter al carro. */
  sound: boolean
  /** Mantiene la pantalla encendida durante la compra. */
  keepAwake: boolean
  /** Aspecto: el del sistema, claro u oscuro. */
  theme: Theme
  /** Blanco y negro puros. */
  contrast: boolean
  set: (changes: Partial<Omit<Prefs, 'set'>>) => void
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      voice: false,
      vibration: true,
      sound: false,
      keepAwake: true,
      theme: 'system',
      contrast: false,
      set: (changes) => set(changes),
    }),
    {
      name: 'crosslist.prefs',
      partialize: ({ voice, vibration, sound, keepAwake, theme, contrast }) => ({
        voice,
        vibration,
        sound,
        keepAwake,
        theme,
        contrast,
      }),
    },
  ),
)
