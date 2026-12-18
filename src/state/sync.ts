/**
 * Enchufa Firestore a los almacenes: arranca la sesión anónima, conecta el
 * hogar guardado en este dispositivo y mantiene al día miembros, tienda,
 * memoria de productos y la lista de la compra. Es la única pieza que une
 * `api` con `state`.
 */
import { signInIfNeeded } from '../api/auth'
import {
  createDefaultStore,
  DEFAULT_STORE_ID,
  finishTrip,
  subscribeProducts,
  subscribeStore,
} from '../api/catalog'
import {
  createHousehold,
  joinHousehold,
  leaveHousehold,
  subscribeHousehold,
  subscribeMembers,
  type MemberProfile,
} from '../api/households'
import { setItemStates, subscribeItems } from '../api/items'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { completeOrder } from '../domain/ordering'
import { summarizeTrip } from '../domain/trip'
import { useApp } from './app'
import { useShopSession } from './shopSession'

const HOUSEHOLD_KEY = 'crosslist.householdId'

let disconnect: (() => void) | null = null
let booting: Promise<void> | null = null

function readStoredHousehold(): string | null {
  try {
    return localStorage.getItem(HOUSEHOLD_KEY)
  } catch {
    return null
  }
}

function storeHousehold(hid: string | null): void {
  try {
    if (hid) localStorage.setItem(HOUSEHOLD_KEY, hid)
    else localStorage.removeItem(HOUSEHOLD_KEY)
  } catch {
    // Sin almacenamiento (modo privado estricto): la sesión dura lo que dure la pestaña.
  }
}

/** Arranca la app: sesión anónima y, si hay hogar guardado, su conexión. Se puede llamar varias veces. */
export function bootApp(): Promise<void> {
  booting ??= (async () => {
    useApp.setState({ phase: 'booting', error: null })
    try {
      const uid = await signInIfNeeded()
      const hid = readStoredHousehold()
      useApp.setState({ uid, phase: 'ready', error: null })
      if (hid) connectHousehold(hid)
    } catch (error) {
      console.error('arranque:', error)
      booting = null
      useApp.setState({
        phase: 'error',
        error: 'No se pudo iniciar la sesión. La primera vez hace falta conexión.',
      })
    }
  })()
  return booting
}

/** Olvida el hogar de este dispositivo (no borra nada en el servidor). */
export function disconnectHousehold(): void {
  disconnect?.()
  disconnect = null
  storeHousehold(null)
  useApp.setState({
    householdId: null,
    household: null,
    householdChecked: false,
    members: [],
    store: null,
    products: new Map(),
  })
  useShopSession.setState({ ready: false, items: [], gateway: null, skipped: [], focusId: null })
}

/** Conecta un hogar y empieza a escuchar sus datos. */
export function connectHousehold(hid: string): void {
  const { uid } = useApp.getState()
  if (!uid) return
  disconnect?.()
  storeHousehold(hid)
  useApp.setState({
    householdId: hid,
    household: null,
    householdChecked: false,
    members: [],
    store: null,
    products: new Map(),
  })
  useShopSession.setState({ ready: false, items: [], skipped: [], focusId: null, undoStack: [] })

  let storeRequested = false
  const unsubs: (() => void)[] = []
  let childrenAttached = false

  /** Oyentes de las subcolecciones: solo cuando el hogar ya está confirmado en el servidor. */
  function attachChildren() {
    if (childrenAttached) return
    childrenAttached = true
    unsubs.push(
      subscribeMembers(hid, (members) => useApp.setState({ members })),
      subscribeStore(hid, DEFAULT_STORE_ID, (store) => {
        if (store) {
          const sectionOrder = completeOrder(store.sectionOrder, DEFAULT_SECTION_ORDER)
          useApp.setState({ store })
          useShopSession.getState().setConfig({ storeName: store.name, sectionOrder })
        } else if (!storeRequested) {
          // Primer uso: el hogar aún no tiene tienda; se crea con el orden por defecto.
          storeRequested = true
          createDefaultStore(hid)
        }
      }),
      subscribeProducts(hid, (list) => {
        const products = new Map(list.map((p) => [p.normName, p]))
        useApp.setState({ products })
        const prices: Record<string, number> = {}
        for (const p of list) {
          const price = p.prices[DEFAULT_STORE_ID]
          if (price) prices[p.normName] = price.lastCents
        }
        useShopSession.getState().setConfig({ prices })
      }),
      subscribeItems(
        hid,
        (items) => useShopSession.getState().setItems(items),
        (error) => console.error('lista:', error),
      ),
    )
  }

  unsubs.push(
    subscribeHousehold(
      hid,
      (household, pending) => {
        useApp.setState({ household, householdChecked: true })
        if (!household) disconnectHousehold()
        else if (!pending) attachChildren()
      },
      () => disconnectHousehold(),
    ),
  )

  useShopSession.getState().connect({
    setStates: (states) => setItemStates(hid, uid, states),
    finish: (items) => {
      const summary = summarizeTrip(items, Date.now())
      finishTrip(hid, DEFAULT_STORE_ID, summary, useApp.getState().products)
    },
  })

  disconnect = () => {
    for (const unsub of unsubs) unsub()
  }
}

/** Crea un hogar nuevo con mi ficha y lo conecta. Lanza si no se puede crear. */
export async function createAndConnectHousehold(
  name: string,
  profile: MemberProfile,
): Promise<void> {
  const { uid } = useApp.getState()
  if (!uid) throw new Error('no-session')
  connectHousehold(await createHousehold(uid, name, profile))
}

/** Se une al hogar de una invitación y lo conecta. Lanza si el código no vale. */
export async function joinAndConnectHousehold(code: string, profile: MemberProfile): Promise<void> {
  const { uid } = useApp.getState()
  if (!uid) throw new Error('no-session')
  connectHousehold(await joinHousehold(code, uid, profile))
}

/** Sale del hogar actual (confirmado por el servidor) y vuelve a la pantalla de inicio. */
export async function leaveCurrentHousehold(): Promise<void> {
  const { uid, householdId } = useApp.getState()
  if (!uid || !householdId) return
  await leaveHousehold(householdId, uid)
  disconnectHousehold()
}
