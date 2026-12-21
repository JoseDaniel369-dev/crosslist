/**
 * Today's trip data that belongs to this device: the (optional) budget and when it started.
 * It does not travel with the household: each person decides how much to spend and counts their own time.
 * It is cleared when the trip finishes.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MAX_TRIP_MS } from '../domain/pace'

interface TripPlan {
  /** Budget for this trip in cents, or `null` if none was set. */
  budgetCents: number | null
  /** Moment the trip started on this device (epoch ms). */
  startedAt: number | null
  setBudget: (cents: number | null) => void
  /** Starts the timer if there is no trip in progress (or if the saved one is from another day). */
  begin: (now?: number) => void
  /** The trip is over: the start and the budget are forgotten. */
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
