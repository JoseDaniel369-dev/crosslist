/**
 * This device's shopping preferences. They are saved in localStorage
 * (they do not travel with the household: each phone has its own tastes and capabilities).
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Theme } from '../lib/theme'

export interface Prefs {
  /** Reads the target aloud. */
  voice: boolean
  /** Short vibration when resolving a product (Android only). */
  vibration: boolean
  /** A soft tick when putting something in the cart. */
  sound: boolean
  /** Keeps the screen on during the trip. */
  keepAwake: boolean
  /** Appearance: the system one, light or dark. */
  theme: Theme
  /** Pure black and white. */
  contrast: boolean
  /** Zen mode: no score, achievements, sounds or confetti. */
  zen: boolean
  /** Hand that pushes the cart: the buttons and the swipe gesture are placed on that side. */
  hand: 'right' | 'left'
  /** Friendly leaderboard on team trips. */
  scoreboard: boolean
  /** Number of pending products on the app icon (Badging API). */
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
