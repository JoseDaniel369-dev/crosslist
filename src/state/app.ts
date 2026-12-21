/**
 * App state: session, the household this device belongs to,
 * its members, the store and the product memory. `sync.ts` fills it
 * from Firestore; screens only read it.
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
  /** This device's household (saved in localStorage). */
  householdId: string | null
  household: Household | null
  /** `true` once it is known whether the household exists and can be read. */
  householdChecked: boolean
  members: Member[]
  /** All the household's stores. */
  stores: Store[]
  /** The active store on this device (see `state/activeStore.ts`). */
  store: Store | null
  products: Map<string, ProductMemory>
  /** Recent trips (newest first). */
  trips: Trip[]
  /** Household game progress; `null` while nothing has been earned. */
  gamification: Gamification | null
  templates: Template[]
  /** Who is shopping right now and where they are. */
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

/** My member profile, if it exists already. */
export function selectMe(state: AppState): Member | null {
  return state.members.find((m) => m.uid === state.uid) ?? null
}
