/**
 * Lo de la compra de hoy que es de este dispositivo: el presupuesto (opcional) y cuándo empezó.
 * No viaja con el hogar: cada persona decide cuánto quiere gastar y cuenta su propio tiempo.
 * Al terminar la compra se vacía.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MAX_TRIP_MS } from '../domain/pace'

interface TripPlan {
  /** Presupuesto de esta compra en céntimos, o `null` si no se ha puesto. */
  budgetCents: number | null
  /** Instante en que empezó la compra en este dispositivo (epoch ms). */
  startedAt: number | null
  setBudget: (cents: number | null) => void
  /** Arranca el cronómetro si no hay una compra en marcha (o si la guardada es de otro día). */
  begin: (now?: number) => void
  /** La compra ha terminado: se olvida el inicio y el presupuesto. */
  reset: () => void
}

export const useTripPlan = create<TripPlan>()(
  persist(
    (set, get) => ({
      budgetCents: null,
      startedAt: null,
      setBudget: (budgetCents) => set({ budgetCents }),
      begin: (now = Date.now()) => {
        const { startedAt } = get()
        if (startedAt !== null && now - startedAt >= 0 && now - startedAt <= MAX_TRIP_MS) return
        set({ startedAt: now })
      },
      reset: () => set({ budgetCents: null, startedAt: null }),
    }),
    {
      name: 'crosslist.tripPlan',
      partialize: ({ budgetCents, startedAt }) => ({ budgetCents, startedAt }),
    },
  ),
)
