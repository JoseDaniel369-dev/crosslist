/**
 * Plugs Firestore into the stores: starts the anonymous session, connects the
 * household saved on this device and keeps members, store,
 * product memory and the shopping list up to date. It is the only piece that joins
 * `api` with `state`.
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

/** What depends on the connected household, blank (when connecting a new one and when disconnecting). */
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

/** Pending count on the app icon, if the user turned it on on this device. */
export function updateBadge(items: readonly Item[] = useShopSession.getState().items): void {
  if (!usePrefs.getState().badge) return
  setBadge(items.filter((it) => it.status === 'pending').length)
}

/**
 * Pushes into the shopping store what depends on the active store: its name, the section
 * order, each product's last price there and the learned route position.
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
    // No storage (strict private mode): the session lasts as long as the tab.
  }
}

/** Starts the app: anonymous session and, if there is a saved household, its connection. It can be called several times. */
export function bootApp(): Promise<void> {
  booting ??= (async () => {
    useApp.setState({ phase: 'booting', error: null })
    try {
      const uid = await signInIfNeeded()
      const hid = readStoredHousehold()
      useApp.setState({ uid, phase: 'ready', error: null })
      if (hid) connectHousehold(hid)
      // If we are back from linking Google by redirect, the result (and the account) is collected.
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

/** Forgets this device's household (it deletes nothing on the server). */
export function disconnectHousehold(): void {
  disconnect?.()
  disconnect = null
  storeHousehold(null)
  useApp.setState({ householdId: null, ...emptyHousehold() })
  useShopSession.setState({ ...emptyShopSession(), gateway: null })
}

/** Connects a household and starts listening to its data. */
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

  /** Subcollection listeners: only once the household is confirmed on the server. */
  function attachChildren() {
    if (childrenAttached) return
    childrenAttached = true
    unsubs.push(
      subscribeMembers(hid, (members) => useApp.setState({ members })),
      subscribeStores(hid, (stores, fromCache) => {
        useApp.setState({ stores })
        applyShopConfig()
        // First use: the household has no store yet; it is created with the default order.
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
        // My split is only valid while I am shopping: one from another day must not hide products.
        const mine = sessions.find((s) => s.uid === uid)
        const live = mine && assignmentIsLive(mine.updatedAt, Date.now())
        useShopSession.getState().setConfig({ assigned: live ? mine.assignedSections : [] })
      }),
      subscribeTemplates(hid, (templates) => useApp.setState({ templates })),
      subscribeTrips(hid, (trips) => useApp.setState({ trips })),
      subscribeGamification(hid, (gamification) => useApp.setState({ gamification })),
      // Changing store on this device changes the route and the prices instantly.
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

/** Creates a new household with my profile and connects it. Throws if it cannot be created. */
export async function createAndConnectHousehold(
  name: string,
  profile: MemberProfile,
): Promise<void> {
  const { uid } = useApp.getState()
  if (!uid) throw new Error('no-session')
  connectHousehold(await createHousehold(uid, name, profile))
}

/** Joins the household of an invite and connects it. Throws if the code is not valid. */
export async function joinAndConnectHousehold(code: string, profile: MemberProfile): Promise<void> {
  const { uid } = useApp.getState()
  if (!uid) throw new Error('no-session')
  connectHousehold(await joinHousehold(code, uid, profile))
}

/**
 * After linking or signing in with Google: if the uid changed (the account already existed), the household
 * of the previous anonymous session is left and the account's one is recovered, if it has one.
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
 * «Borrar mis datos»: the household data as appropriate, the sign-in account and everything saved on this
 * device. It ends by reloading the app, which starts as if it were the first time.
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
    // No storage means there is nothing local to delete.
  }
  window.location.replace('/')
}

/** Leaves the current household (confirmed by the server) and goes back to the start screen. */
export async function leaveCurrentHousehold(): Promise<void> {
  const { uid, householdId } = useApp.getState()
  if (!uid || !householdId) return
  await leaveHousehold(householdId, uid)
  disconnectHousehold()
}
