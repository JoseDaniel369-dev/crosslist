/**
 * Tienda activa de este dispositivo. Cada móvil elige la suya: quien compra en Lidl mientras otro
 * compra en Mercadona no debe cambiarle el recorrido al otro. Se guarda en localStorage.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ActiveStoreState {
  /** `null` = la habitual del hogar (ver `pickActiveStore`). */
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
