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
  /** Modo zen: sin puntuación, logros, sonidos ni confeti. */
  zen: boolean
  /** Mano con la que se empuja el carro: los botones y el gesto de deslizar se colocan de ese lado. */
  hand: 'right' | 'left'
  /** Marcador amistoso en las compras en equipo. */
  scoreboard: boolean
  /** Número de pendientes en el icono de la app (Badging API). */
  badge: boolean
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
      zen: false,
      hand: 'right',
      scoreboard: true,
      badge: false,
      set: (changes) => set(changes),
    }),
    {
      name: 'crosslist.prefs',
      partialize: ({
        voice,
        vibration,
        sound,
        keepAwake,
        theme,
        contrast,
        zen,
        hand,
        scoreboard,
        badge,
      }) => ({
        voice,
        vibration,
        sound,
        keepAwake,
        theme,
        contrast,
        zen,
        hand,
        scoreboard,
        badge,
      }),
    },
  ),
)
