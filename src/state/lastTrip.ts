/**
 * The trip that just finished, to show its summary. It only lives in memory: the history
 * (`trips` in Firestore) is what is kept.
 */
import { create } from 'zustand'
import type { TripReport } from '../domain/report'

interface LastTripState {
  report: TripReport | null
  show: (report: TripReport | null) => void
}

export const useLastTrip = create<LastTripState>()((set) => ({
  report: null,
  show: (report) => set({ report }),
}))
