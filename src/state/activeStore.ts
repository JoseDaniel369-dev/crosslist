/**
 * This device's active store. Each phone picks its own: whoever shops at Lidl while someone else
 * shops at Mercadona must not change the other one's route. It is saved in localStorage.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ActiveStoreState {
  /** `null` = the household's usual store (see `pickActiveStore`). */
  storeId: string | null
  choose: (storeId: string | null) => void
}

export const useActiveStore = create<ActiveStoreState>()(
  persist(
    (set) => ({
      storeId: null,
      choose: (storeId) => set({ storeId }),
    }),
    { name: 'crosslist.activeStore', partialize: ({ storeId }) => ({ storeId }) },
  ),
)
