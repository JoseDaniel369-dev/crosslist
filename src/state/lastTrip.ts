/**
 * La compra que se acaba de terminar, para enseñar su resumen. Vive solo en memoria: el historial
 * (`trips` en Firestore) es lo que se conserva.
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
