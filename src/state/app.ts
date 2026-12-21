/**
 * Estado de la aplicación: sesión, hogar al que pertenece este dispositivo,
 * sus miembros, la tienda y la memoria de productos. Lo rellena `sync.ts`
 * desde Firestore; las pantallas solo lo leen.
 */
import { create } from 'zustand'
import type { Gamification } from '../domain/achievements'
import type { Session } from '../domain/presence'
import type { Template } from '../domain/templates'
import type { Household, Member, ProductMemory, Store, Trip } from '../domain/types'

export type Phase = 'booting' | 'ready' | 'error'

export interface AppState {
  phase: Phase
  error: string | null
  uid: string | null
  /** Hogar de este dispositivo (guardado en localStorage). */
  householdId: string | null
  household: Household | null
  /** `true` cuando ya se sabe si el hogar existe y se puede leer. */
  householdChecked: boolean
  members: Member[]
  /** Todas las tiendas del hogar. */
  stores: Store[]
  /** La tienda activa en este dispositivo (ver `state/activeStore.ts`). */
  store: Store | null
  products: Map<string, ProductMemory>
  /** Compras recientes (la más nueva primero). */
  trips: Trip[]
  /** Progreso de juego del hogar; `null` mientras no se ha ganado nada. */
  gamification: Gamification | null
  templates: Template[]
  /** Quién está comprando ahora y por dónde va. */
  sessions: Session[]
}

export const useApp = create<AppState>()(() => ({
  phase: 'booting',
  error: null,
  uid: null,
  householdId: null,
  household: null,
  householdChecked: false,
  members: [],
  stores: [],
  store: null,
  products: new Map(),
  trips: [],
  gamification: null,
  templates: [],
  sessions: [],
}))

/** Mi ficha de miembro, si ya existe. */
export function selectMe(state: AppState): Member | null {
  return state.members.find((m) => m.uid === state.uid) ?? null
}
