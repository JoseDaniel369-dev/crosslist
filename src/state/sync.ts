/**
 * Enchufa Firestore a los almacenes: arranca la sesión anónima, conecta el
 * hogar guardado en este dispositivo y mantiene al día miembros, tienda,
 * memoria de productos y la lista de la compra. Es la única pieza que une
 * `api` con `state`.
 */
import { signInIfNeeded } from '../api/auth'
import { createDefaultStore, subscribeProducts, subscribeStores } from '../api/catalog'
import {
  createHousehold,
  joinHousehold,
  leaveHousehold,
  subscribeHousehold,
  subscribeMembers,
  type MemberProfile,
} from '../api/households'
import { setItemStates, subscribeItems } from '../api/items'
import { deleteMyData, deleteSignIn, wipeLocalCache } from '../api/privacy'
import { findHouseholdOf, finishRedirect, type LinkResult } from '../api/accountLink'
import { subscribeSessions } from '../api/presence'
import { subscribeTemplates } from '../api/templates'
import { subscribeGamification, subscribeTrips } from '../api/trips'
import { DEFAULT_SECTION_ORDER } from '../data/sections'
import { assignmentIsLive } from '../domain/assignment'
import { completeOrder } from '../domain/ordering'
import type { Item } from '../domain/types'
import { setBadge } from '../lib/badge'
import { pickActiveStore } from '../domain/stores'
import { useActiveStore } from './activeStore'
import { useApp } from './app'
import { usePrefs } from './prefs'
import { completeTrip } from './completeTrip'
import { useShopSession } from './shopSession'

const HOUSEHOLD_KEY = 'crosslist.householdId'

let disconnect: (() => void) | null = null
let booting: Promise<void> | null = null

/** Lo que depende del hogar conectado, en blanco (al conectar uno nuevo y al desconectar). */
function emptyHousehold() {
  return {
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
  }
}

function emptyShopSession() {
  return {
    ready: false,
    items: [],
    skipped: [],
    focusId: null,
    undoStack: [],
    fresh: {},
    assigned: [],
    uid: null,
  }
}

/** Pendientes en el icono de la app, si el usuario lo ha activado en este dispositivo. */
export function updateBadge(items: readonly Item[] = useShopSession.getState().items): void {
  if (!usePrefs.getState().badge) return
  setBadge(items.filter((it) => it.status === 'pending').length)
}

/**
 * Vuelca al almacén de la compra lo que depende de la tienda activa: su nombre, el orden de
 * secciones, el último precio de cada producto en ella y la posición aprendida del recorrido.
 */
function applyShopConfig(): void {
  const { stores, products } = useApp.getState()
  const store = pickActiveStore(stores, useActiveStore.getState().storeId)
  useApp.setState({ store })
  if (!store) return
  const prices: Record<string, number> = {}
  const ranks: Record<string, number> = {}
  for (const p of products.values()) {
    const price = p.prices[store.id]
    if (price) prices[p.normName] = price.lastCents
    const rank = p.rank[store.id]
    if (rank !== undefined) ranks[p.normName] = rank
  }
  useShopSession.getState().setConfig({
    storeName: store.name,
    sectionOrder: completeOrder(store.sectionOrder, DEFAULT_SECTION_ORDER),
    prices,
    ranks,
  })
}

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
      // Si volvemos de vincular Google por redirección, se recoge el resultado (y la cuenta).
      const redirected = await finishRedirect()
      if (redirected) await adoptAccount(redirected)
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
  useApp.setState({ householdId: null, ...emptyHousehold() })
  useShopSession.setState({ ...emptyShopSession(), gateway: null })
}

/** Conecta un hogar y empieza a escuchar sus datos. */
export function connectHousehold(hid: string): void {
  const { uid } = useApp.getState()
  if (!uid) return
  disconnect?.()
  storeHousehold(hid)
  useApp.setState({ householdId: hid, ...emptyHousehold() })
  useShopSession.setState({ ...emptyShopSession(), uid })

  let storeRequested = false
  const unsubs: (() => void)[] = []
  let childrenAttached = false

  /** Oyentes de las subcolecciones: solo cuando el hogar ya está confirmado en el servidor. */
  function attachChildren() {
    if (childrenAttached) return
    childrenAttached = true
    unsubs.push(
      subscribeMembers(hid, (members) => useApp.setState({ members })),
      subscribeStores(hid, (stores, fromCache) => {
        useApp.setState({ stores })
        applyShopConfig()
        // Primer uso: el hogar aún no tiene tienda; se crea con el orden por defecto.
        if (stores.length === 0 && !fromCache && !storeRequested) {
          storeRequested = true
          createDefaultStore(hid)
        }
      }),
      subscribeProducts(hid, (list) => {
        useApp.setState({ products: new Map(list.map((p) => [p.normName, p])) })
        applyShopConfig()
      }),
      subscribeSessions(hid, (sessions) => {
        useApp.setState({ sessions })
        // Mi reparto solo vale mientras estoy comprando: uno de otro día no debe esconder productos.
        const mine = sessions.find((s) => s.uid === uid)
        const live = mine && assignmentIsLive(mine.updatedAt, Date.now())
        useShopSession.getState().setConfig({ assigned: live ? mine.assignedSections : [] })
      }),
      subscribeTemplates(hid, (templates) => useApp.setState({ templates })),
      subscribeTrips(hid, (trips) => useApp.setState({ trips })),
      subscribeGamification(hid, (gamification) => useApp.setState({ gamification })),
      // Cambiar de tienda en este dispositivo cambia el recorrido y los precios al instante.
      useActiveStore.subscribe((state, previous) => {
        if (state.storeId !== previous.storeId) applyShopConfig()
      }),
      subscribeItems(
        hid,
        (items) => {
          useShopSession.getState().setItems(items)
          updateBadge(items)
        },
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
    finish: (items) => completeTrip(hid, items),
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

/**
 * Tras vincular o entrar con Google: si el uid ha cambiado (la cuenta ya existía), se deja el hogar
 * de la sesión anónima anterior y se recupera el de la cuenta, si lo tiene.
 */
export async function adoptAccount(result: LinkResult): Promise<'recovered' | 'empty' | 'same'> {
  if (result.status !== 'switched') return 'same'
  disconnectHousehold()
  useApp.setState({ uid: result.uid })
  const hid = await findHouseholdOf(result.uid)
  if (!hid) return 'empty'
  connectHousehold(hid)
  return 'recovered'
}

/**
 * «Borrar mis datos»: lo del hogar según corresponda, la cuenta de acceso y todo lo guardado en este
 * dispositivo. Termina recargando la app, que arranca como si fuera la primera vez.
 */
export async function deleteEverything(): Promise<void> {
  const { uid, householdId } = useApp.getState()
  if (uid && householdId) await deleteMyData(householdId, uid)
  await deleteSignIn()
  disconnect?.()
  disconnect = null
  await wipeLocalCache()
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('crosslist.')) localStorage.removeItem(key)
    }
  } catch {
    // Sin almacenamiento no hay nada local que borrar.
  }
  window.location.replace('/')
}

/** Sale del hogar actual (confirmado por el servidor) y vuelve a la pantalla de inicio. */
export async function leaveCurrentHousehold(): Promise<void> {
  const { uid, householdId } = useApp.getState()
  if (!uid || !householdId) return
  await leaveHousehold(householdId, uid)
  disconnectHousehold()
}
