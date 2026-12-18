/**
 * Estado de la aplicación: sesión, hogar al que pertenece este dispositivo,
 * sus miembros, la tienda y la memoria de productos. Lo rellena `sync.ts`
 * desde Firestore; las pantallas solo lo leen.
 */
import { create } from 'zustand'
import type { Household, Member, ProductMemory, Store } from '../domain/types'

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
  store: Store | null
  products: Map<string, ProductMemory>
}

export const useApp = create<AppState>()(() => ({
  phase: 'booting',
  error: null,
  uid: null,
  householdId: null,
  household: null,
  householdChecked: false,
  members: [],
  store: null,
  products: new Map(),
}))

/** Mi ficha de miembro, si ya existe. */
export function selectMe(state: AppState): Member | null {
  return state.members.find((m) => m.uid === state.uid) ?? null
}
