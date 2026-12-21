import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const HID = 'hogar-alice'
const CODE = 'codigo-largo-y-aleatorio-123'
const T0 = Timestamp.fromMillis(1_700_000_000_000)

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-crosslist',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  })
})

afterAll(async () => {
  await env.cleanup()
})

const validItem = (uid: string, over: Record<string, unknown> = {}) => ({
  name: 'Leche entera',
  normName: 'leche entera',
  qty: 2,
  unit: null,
  note: null,
  sectionId: 'lacteos-huevos',
  status: 'pending',
  priceCents: null,
  addedBy: uid,
  addedAt: serverTimestamp(),
  checkedAt: null,
  checkedBy: null,
  ...over,
})

/** Product already saved (without going through the rules) to test updates. */
const seedItem = (over: Record<string, unknown> = {}) => ({
  ...validItem('alice', { addedAt: T0 }),
  ...over,
})

beforeEach(async () => {
  await env.clearFirestore()
  // Initial state: Alice's household with a valid invite and a product.
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'households', HID), { name: 'Casa', members: ['alice'], createdAt: T0 })
    await setDoc(doc(db, 'invites', CODE), {
      householdId: HID,
      householdName: 'Casa',
      createdBy: 'alice',
      inviterName: 'Ana',
      createdAt: Timestamp.now(),
    })
    await setDoc(doc(db, 'households', HID, 'items', 'leche'), seedItem())
  })
})

const as = (uid: string) => env.authenticatedContext(uid).firestore()

/** Makes Bob a member without going through the rules. */
async function addBob() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'households', HID), { members: ['alice', 'bob'] })
  })
}

describe('households', () => {
  const create = (members: string[], extra: Record<string, unknown> = {}) => ({
    name: 'Bob',
    members,
    createdAt: serverTimestamp(),
    ...extra,
  })

  it('a user can create their own household', async () => {
    await assertSucceeds(setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob'])))
  })

  it('a household cannot be created with other people in it', async () => {
    await assertFails(setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob', 'eve'])))
  })

  it('extra fields and an empty or huge name are not accepted', async () => {
    const ref = doc(as('bob'), 'households', 'hogar-bob')
    await assertFails(setDoc(ref, create(['bob'], { admin: true })))
    await assertFails(setDoc(ref, create(['bob'], { name: '' })))
    await assertFails(setDoc(ref, create(['bob'], { name: 'x'.repeat(61) })))
    await assertFails(setDoc(ref, create(['bob'], { createdAt: T0 })))
  })

  it('a household cannot be created with a joinCode already set', async () => {
    await assertFails(
      setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob'], { joinCode: CODE })),
    )
  })

  it('a non-member cannot read the household or its products', async () => {
    await assertFails(getDoc(doc(as('bob'), 'households', HID)))
    await assertFails(getDoc(doc(as('bob'), 'households', HID, 'items', 'leche')))
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'items')))
  })

  it('without a session nothing can be accessed', async () => {
    const anon = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(anon, 'households', HID)))
    await assertFails(getDoc(doc(anon, 'invites', CODE)))
  })

  it('a member changes the name, but not members or createdAt', async () => {
    const ref = doc(as('alice'), 'households', HID)
    await assertSucceeds(updateDoc(ref, { name: 'Nuestra casa' }))
    await assertFails(updateDoc(ref, { name: '' }))
    await assertFails(updateDoc(ref, { members: ['alice', 'eve'] }))
    await assertFails(updateDoc(ref, { createdAt: serverTimestamp() }))
  })

  it('a household with more than one member is not deleted', async () => {
    await addBob()
    await assertFails(deleteDoc(doc(as('alice'), 'households', HID)))
  })
})

describe('joining with an invite', () => {
  it('with a valid code, Bob joins and can already read the list', async () => {
    const bob = as('bob')
    await assertSucceeds(
      updateDoc(doc(bob, 'households', HID), { members: arrayUnion('bob'), joinCode: CODE }),
    )
    await assertSucceeds(getDoc(doc(bob, 'households', HID, 'items', 'leche')))
  })

  it('with an invalid code he cannot join', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), {
        members: arrayUnion('bob'),
        joinCode: 'codigo-falso',
      }),
    )
  })

  it('another household code does not work', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'households', 'otro'), { name: 'Otro', members: ['zoe'], createdAt: T0 })
      await setDoc(doc(db, 'invites', 'codigo-del-otro-hogar-1'), {
        householdId: 'otro',
        householdName: 'Otro',
        createdBy: 'zoe',
        inviterName: 'Zoe',
        createdAt: T0,
      })
    })
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), {
        members: arrayUnion('bob'),
        joinCode: 'codigo-del-otro-hogar-1',
      }),
    )
  })

  it('cannot add another person instead of himself', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), { members: arrayUnion('eve'), joinCode: CODE }),
    )
  })

  it('when joining cannot change other household fields', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), {
        members: arrayUnion('bob'),
        joinCode: CODE,
        name: 'Hackeado',
      }),
    )
  })

  it('a member cannot kick out others by changing members', async () => {
    await addBob()
    await assertFails(updateDoc(doc(as('bob'), 'households', HID), { members: ['bob'] }))
  })
})

describe('member profile', () => {
  const member = (over: Record<string, unknown> = {}) => ({
    displayName: 'Ana',
    color: '#d94f30',
    joinedAt: serverTimestamp(),
    ...over,
  })

  it('each member creates and edits only their own profile', async () => {
    await addBob()
    await assertSucceeds(setDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), member()))
    await assertSucceeds(
      updateDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), {
        displayName: 'Roberto',
        color: '#112233',
      }),
    )
  })

  it('cannot create or edit the profile of another member', async () => {
    await addBob()
    await assertFails(setDoc(doc(as('bob'), 'households', HID, 'members', 'alice'), member()))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'households', HID, 'members', 'alice'),
        member({ joinedAt: T0 }),
      )
    })
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID, 'members', 'alice'), { displayName: 'Falso' }),
    )
  })

  it('validates name and color and does not allow changing the join date', async () => {
    const ref = doc(as('alice'), 'households', HID, 'members', 'alice')
    await assertFails(setDoc(ref, member({ displayName: '' })))
    await assertFails(setDoc(ref, member({ displayName: 'x'.repeat(31) })))
    await assertFails(setDoc(ref, member({ color: 'rojo' })))
    await assertFails(setDoc(ref, member({ isAdmin: true })))
    await assertSucceeds(setDoc(ref, member()))
    await assertFails(updateDoc(ref, { joinedAt: Timestamp.fromMillis(5) }))
  })

  it('a non-member neither writes nor reads profiles nor deletes another one', async () => {
    await assertFails(setDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), member()))
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'members')))
    await assertFails(deleteDoc(doc(as('bob'), 'households', HID, 'members', 'alice')))
  })

  it('each member can delete only their own profile (when leaving the household)', async () => {
    await assertSucceeds(deleteDoc(doc(as('alice'), 'households', HID, 'members', 'alice')))
  })
})

describe('list products', () => {
  const item = (id: string) => doc(as('alice'), 'households', HID, 'items', id)

  it('a member reads and creates products signed with their uid', async () => {
    await assertSucceeds(getDoc(item('leche')))
    await assertSucceeds(setDoc(item('pan'), validItem('alice', { name: 'Pan', normName: 'pan' })))
  })

  it('cannot create on behalf of someone else, already crossed off or with invalid data', async () => {
    await assertFails(setDoc(item('a'), validItem('bob')))
    await assertFails(setDoc(item('b'), validItem('alice', { status: 'cart' })))
    await assertFails(setDoc(item('c'), validItem('alice', { sectionId: 'inventada' })))
    await assertFails(setDoc(item('d'), validItem('alice', { qty: 0 })))
    await assertFails(setDoc(item('e'), validItem('alice', { qty: 100 })))
    await assertFails(setDoc(item('f'), validItem('alice', { qty: 1.5 })))
    await assertFails(setDoc(item('g'), validItem('alice', { name: 'x'.repeat(121) })))
    await assertFails(setDoc(item('h'), validItem('alice', { note: 'x'.repeat(201) })))
    await assertFails(setDoc(item('i'), validItem('alice', { priceCents: -1 })))
    await assertFails(setDoc(item('j'), validItem('alice', { priceCents: 2.5 })))
    await assertFails(setDoc(item('k'), validItem('alice', { extra: 'x' })))
    await assertFails(setDoc(item('l'), validItem('alice', { addedAt: T0 })))
    await assertFails(setDoc(item('m'), { ...validItem('alice'), name: 5 }))
  })

  it('when putting it in the cart, the cross-off is signed with the server time and the own uid', async () => {
    await addBob()
    const ref = doc(as('bob'), 'households', HID, 'items', 'leche')
    await assertSucceeds(
      updateDoc(ref, {
        status: 'cart',
        priceCents: 115,
        checkedAt: serverTimestamp(),
        checkedBy: 'bob',
      }),
    )
  })

  it('cannot cross off on behalf of someone else or with a made-up time', async () => {
    await addBob()
    const ref = doc(as('bob'), 'households', HID, 'items', 'leche')
    await assertFails(
      updateDoc(ref, { status: 'cart', checkedAt: serverTimestamp(), checkedBy: 'alice' }),
    )
    await assertFails(updateDoc(ref, { status: 'cart', checkedAt: T0, checkedBy: 'bob' }))
    await assertFails(updateDoc(ref, { status: 'cart', checkedAt: null, checkedBy: null }))
  })

  it('"no hay" is also signed, and reopening clears the signature', async () => {
    const ref = item('leche')
    await assertSucceeds(
      updateDoc(ref, { status: 'missing', checkedAt: serverTimestamp(), checkedBy: 'alice' }),
    )
    await assertSucceeds(updateDoc(ref, { status: 'pending', checkedAt: null, checkedBy: null }))
    await assertFails(updateDoc(ref, { status: 'pending', checkedBy: 'alice' }))
  })

  it('editing an already crossed-off product does not change who crossed it off', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'households', HID, 'items', 'pan'),
        seedItem({ status: 'cart', checkedAt: T0, checkedBy: 'alice' }),
      )
    })
    const ref = item('pan')
    await assertSucceeds(updateDoc(ref, { note: 'integral', priceCents: 99 }))
    await assertFails(updateDoc(ref, { checkedBy: 'bob' }))
  })

  it('authorship and creation date do not change', async () => {
    await assertFails(updateDoc(item('leche'), { addedBy: 'bob' }))
    await assertFails(updateDoc(item('leche'), { addedAt: serverTimestamp() }))
  })

  it('the update also validates the data', async () => {
    await assertFails(updateDoc(item('leche'), { name: 'x'.repeat(500) }))
    await assertFails(updateDoc(item('leche'), { status: 'comprado' }))
    await assertFails(updateDoc(item('leche'), { qty: -3 }))
    await assertFails(updateDoc(item('leche'), { extra: 1 }))
  })

  it('a member deletes products; a stranger can do nothing', async () => {
    await assertSucceeds(deleteDoc(item('leche')))
    const eve = as('eve')
    const ref = doc(eve, 'households', HID, 'items', 'x')
    await assertFails(setDoc(ref, validItem('eve')))
    await assertFails(updateDoc(doc(eve, 'households', HID, 'items', 'leche'), { note: 'x' }))
    await assertFails(deleteDoc(doc(eve, 'households', HID, 'items', 'leche')))
  })
})

describe('stores, product memory and trips', () => {
  const ORDER = ['frutas-verduras', 'panaderia', 'congelados']

  it('saves a store with its section order', async () => {
    const ref = doc(as('alice'), 'households', HID, 'stores', 'principal')
    await assertSucceeds(setDoc(ref, { name: 'Mi súper', sectionOrder: ORDER }))
    await assertFails(
      setDoc(ref, { name: 'Mi súper', sectionOrder: ['frutas-verduras', 'frutas-verduras'] }),
    )
    await assertFails(setDoc(ref, { name: 'Mi súper', sectionOrder: ['pasillo-secreto'] }))
    await assertFails(setDoc(ref, { name: '', sectionOrder: ORDER }))
    await assertFails(setDoc(ref, { name: 'Mi súper', sectionOrder: ORDER, extra: 1 }))
  })

  it('saves a product memory and rejects invalid data', async () => {
    const ref = doc(as('alice'), 'households', HID, 'products', 'leche entera')
    const product = {
      displayName: 'Leche entera',
      sectionId: 'lacteos-huevos',
      timesBought: 1,
      lastBoughtAt: serverTimestamp(),
      prices: { principal: { lastCents: 115, prevCents: null, at: Timestamp.now() } },
    }
    await assertSucceeds(setDoc(ref, product))
    await assertFails(setDoc(ref, { ...product, timesBought: -1 }))
    await assertFails(setDoc(ref, { ...product, sectionId: 'otra' }))
    await assertFails(setDoc(ref, { ...product, extra: true }))
  })

  it('saves a finished trip; trips are never deleted or rewritten', async () => {
    const ref = doc(as('alice'), 'households', HID, 'trips', 'v1')
    await assertSucceeds(
      setDoc(ref, {
        storeId: 'principal',
        startedAt: Timestamp.now(),
        endedAt: Timestamp.now(),
        participants: ['alice'],
        sequence: [{ normName: 'leche', at: 1, by: 'alice' }],
        missing: [],
        totalCents: 230,
      }),
    )
    // With more members in the household, the history is not deleted.
    await addBob()
    await assertFails(deleteDoc(ref))
    await assertFails(setDoc(ref, { storeId: 'principal' }))
    // Not even with valid data: the history cannot be rewritten.
    await assertFails(updateDoc(ref, { totalCents: 1 }))
    await assertFails(
      setDoc(ref, {
        storeId: 'principal',
        startedAt: Timestamp.now(),
        endedAt: Timestamp.now(),
        participants: ['alice'],
        sequence: [],
        missing: [],
        totalCents: 0,
      }),
    )
  })

  it('a stranger neither reads nor writes in any of them', async () => {
    const eve = as('eve')
    await assertFails(
      setDoc(doc(eve, 'households', HID, 'stores', 's'), { name: 'x', sectionOrder: [] }),
    )
    await assertFails(getDocs(collection(eve, 'households', HID, 'trips')))
  })
})

describe('invites', () => {
  const invite = (uid: string, over: Record<string, unknown> = {}) => ({
    householdId: HID,
    householdName: 'Casa',
    createdBy: uid,
    inviterName: 'Ana',
    createdAt: serverTimestamp(),
    ...over,
  })

  it('only a member creates invites for their household', async () => {
    await assertSucceeds(
      setDoc(doc(as('alice'), 'invites', 'nuevo-codigo-largo-1'), invite('alice')),
    )
    await assertFails(setDoc(doc(as('bob'), 'invites', 'otro-codigo-largo-22'), invite('bob')))
  })

  it('they are not signed on behalf of someone else, nor with short codes or extra fields', async () => {
    await assertFails(setDoc(doc(as('alice'), 'invites', 'nuevo-codigo-largo-1'), invite('bob')))
    await assertFails(setDoc(doc(as('alice'), 'invites', 'corto'), invite('alice')))
    await assertFails(
      setDoc(doc(as('alice'), 'invites', 'nuevo-codigo-largo-1'), invite('alice', { admin: 1 })),
    )
    await assertFails(
      setDoc(
        doc(as('alice'), 'invites', 'nuevo-codigo-largo-1'),
        invite('alice', { createdAt: T0 }),
      ),
    )
  })

  it('requires the household and inviter names, with bounded length', async () => {
    const ref = doc(as('alice'), 'invites', 'nuevo-codigo-largo-1')
    await assertFails(setDoc(ref, invite('alice', { householdName: '' })))
    await assertFails(setDoc(ref, invite('alice', { inviterName: 'x'.repeat(31) })))
    await assertFails(
      setDoc(ref, { householdId: HID, createdBy: 'alice', createdAt: serverTimestamp() }),
    )
  })

  it('with a session an invite can be read by its code, but not listed', async () => {
    await assertSucceeds(getDoc(doc(as('bob'), 'invites', CODE)))
    await assertFails(getDocs(collection(as('bob'), 'invites')))
  })

  it('they are not edited; only a member deletes them', async () => {
    await assertFails(updateDoc(doc(as('alice'), 'invites', CODE), { createdBy: 'bob' }))
    await assertFails(deleteDoc(doc(as('bob'), 'invites', CODE)))
    await assertSucceeds(deleteDoc(doc(as('alice'), 'invites', CODE)))
  })
})

describe('invite expiry', () => {
  const EXPIRED = 'codigo-caducado-largo-99'
  const DAY = 24 * 60 * 60 * 1000

  async function seedInvite(code: string, ageMs: number) {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'invites', code), {
        householdId: HID,
        householdName: 'Casa',
        createdBy: 'alice',
        inviterName: 'Ana',
        createdAt: Timestamp.fromMillis(Date.now() - ageMs),
      })
    })
  }

  const join = (code: string) =>
    updateDoc(doc(as('bob'), 'households', HID), { members: arrayUnion('bob'), joinCode: code })

  it('a 6-day-old invite can still be read and used to join', async () => {
    await seedInvite(EXPIRED, 6 * DAY)
    await assertSucceeds(getDoc(doc(as('bob'), 'invites', EXPIRED)))
    await assertSucceeds(join(EXPIRED))
  })

  it('an invite older than 7 days cannot be read or used to join', async () => {
    await seedInvite(EXPIRED, 8 * DAY)
    await assertFails(getDoc(doc(as('bob'), 'invites', EXPIRED)))
    await assertFails(join(EXPIRED))
  })

  it('the valid invite of another code still works', async () => {
    await seedInvite(EXPIRED, 8 * DAY)
    await assertSucceeds(join(CODE))
  })
})

describe('leaving the household', () => {
  const leave = (uid: string, members: string[]) =>
    updateDoc(doc(as(uid), 'households', HID), { members })

  it('a member removes themselves and deletes their profile in the same batch', async () => {
    await addBob()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'households', HID, 'members', 'bob'), {
        displayName: 'Bob',
        color: '#475569',
        joinedAt: T0,
      })
    })
    const db = as('bob')
    const batch = writeBatch(db)
    batch.delete(doc(db, 'households', HID, 'members', 'bob'))
    batch.update(doc(db, 'households', HID), { members: ['alice'] })
    await assertSucceeds(batch.commit())
    // No longer a member: cannot read the list.
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'items')))
  })

  it('cannot kick out another member or delete their profile', async () => {
    await addBob()
    await assertFails(leave('alice', ['alice']))
    await assertFails(deleteDoc(doc(as('alice'), 'households', HID, 'members', 'bob')))
  })

  it('the last member cannot leave the household empty', async () => {
    await assertFails(leave('alice', []))
  })

  it('when leaving nothing else can change (name, joinCode…)', async () => {
    await addBob()
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), { members: ['alice'], name: 'Mío' }),
    )
    await assertFails(updateDoc(doc(as('bob'), 'households', HID), { members: ['bob', 'eve'] }))
  })

  it('a stranger cannot "leave" a household that is not theirs', async () => {
    await assertFails(leave('eve', ['alice']))
  })
})

describe('large batches', () => {
  it('a member imports 60 products at once (pasted list)', async () => {
    const db = as('alice')
    const batch = writeBatch(db)
    for (let i = 0; i < 60; i++) {
      batch.set(
        doc(db, 'households', HID, 'items', 'p' + i),
        validItem('alice', { name: 'Producto ' + i, normName: 'producto ' + i }),
      )
    }
    await assertSucceeds(batch.commit())
  })

  it('a batch with a single invalid product is rejected as a whole', async () => {
    const db = as('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'households', HID, 'items', 'ok'), validItem('alice'))
    batch.set(doc(db, 'households', HID, 'items', 'mal'), validItem('alice', { qty: 500 }))
    await assertFails(batch.commit())
  })
})

describe('anything not in the model is denied', () => {
  it('neither unknown subcollections nor loose documents in meta', async () => {
    await assertFails(setDoc(doc(as('alice'), 'households', HID, 'secretos', 'x'), { a: 1 }))
    await assertFails(setDoc(doc(as('alice'), 'households', HID, 'meta', 'otro'), GAMIFICATION))
    await assertFails(setDoc(doc(as('alice'), 'usuarios', 'alice'), { a: 1 }))
  })
})

// ───────────────────────────── F2 ─────────────────────────────

const trip = (over: Record<string, unknown> = {}) => ({
  storeId: 'principal',
  startedAt: Timestamp.now(),
  endedAt: Timestamp.now(),
  participants: ['alice'],
  sequence: [{ normName: 'leche', at: 1, by: 'alice' }],
  missing: [],
  totalCents: 230,
  ...over,
})

const GAMIFICATION = {
  streak: 2,
  bestStreak: 3,
  lastPerfectWeek: '2026-W50',
  records: { bestScore: 96, fastestMs: 600000 },
  counters: { trips: 7, purchased: 120, noForgetting: 5 },
  unlocked: { 'primera-compra': 1_700_000_000_000 },
}

describe('F2: new trip fields', () => {
  const ref = () => doc(as('alice'), 'households', HID, 'trips', 'v2')

  it('accepts budget, score, returns and forgotten products', async () => {
    await assertSucceeds(
      setDoc(ref(), trip({ budgetCents: 6000, score: 92, backtracks: 1, forgotten: 0 })),
    )
  })

  it('rejects out-of-range values or values of another type', async () => {
    await assertFails(setDoc(ref(), trip({ budgetCents: -1 })))
    await assertFails(setDoc(ref(), trip({ budgetCents: 1.5 })))
    await assertFails(setDoc(ref(), trip({ score: 101 })))
    await assertFails(setDoc(ref(), trip({ score: -3 })))
    await assertFails(setDoc(ref(), trip({ backtracks: 501 })))
    await assertFails(setDoc(ref(), trip({ forgotten: 'ninguno' })))
    await assertFails(setDoc(ref(), trip({ extra: true })))
  })
})

describe('F2: partial quantities (qtyInCart)', () => {
  const ref = () => doc(as('alice'), 'households', HID, 'items', 'leche')
  const toCart = (extra: Record<string, unknown>) => ({
    ...seedItem(),
    status: 'cart',
    priceCents: 115,
    checkedAt: serverTimestamp(),
    checkedBy: 'alice',
    ...extra,
  })

  it('less than requested can go into the cart, never more', async () => {
    // The seed product requests 2.
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 1 })))
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 2 })))
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 0 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: 3 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: -1 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: 1.5 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: '1' })))
  })

  it('without a requested quantity, one unit at most', async () => {
    await assertSucceeds(setDoc(ref(), toCart({ qty: null, qtyInCart: 1 })))
    await assertFails(setDoc(ref(), toCart({ qty: null, qtyInCart: 2 })))
  })

  it('qtyInCart can be null or absent (products older than F2)', async () => {
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: null })))
    await assertSucceeds(setDoc(ref(), toCart({})))
  })

  it('when creating a new product null is accepted and an invalid value is rejected', async () => {
    const created = doc(as('alice'), 'households', HID, 'items', 'nuevo')
    await assertSucceeds(setDoc(created, validItem('alice', { qtyInCart: null })))
    await assertFails(setDoc(created, validItem('alice', { qtyInCart: 9 })))
  })
})

describe('F2: live presence (sessions)', () => {
  const session = (over: Record<string, unknown> = {}) => ({
    storeId: 'principal',
    currentSectionId: 'lacteos-huevos',
    done: 5,
    total: 12,
    assignedSections: [],
    updatedAt: serverTimestamp(),
    ...over,
  })
  const ref = (uid: string, as_ = uid) => doc(as(as_), 'households', HID, 'sessions', uid)

  it('each member writes and deletes their own', async () => {
    await assertSucceeds(setDoc(ref('alice'), session()))
    await assertSucceeds(setDoc(ref('alice'), session({ done: 6 })))
    await assertSucceeds(deleteDoc(ref('alice')))
  })

  it('nobody writes another member session, except to assign sections to a member', async () => {
    await addBob()
    await assertSucceeds(setDoc(ref('alice'), session()))
    // Bob cannot create or rewrite Alice's…
    await assertFails(setDoc(ref('alice', 'bob'), session({ done: 1 })))
    await assertFails(updateDoc(ref('alice', 'bob'), { done: 12, updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(ref('alice', 'bob')))
    // …but assigning them sections is allowed.
    await assertSucceeds(
      updateDoc(ref('alice', 'bob'), {
        assignedSections: ['frutas-verduras', 'panaderia'],
        updatedAt: serverTimestamp(),
      }),
    )
    // And another member session cannot be created, not even to assign sections.
    await assertFails(setDoc(ref('bob', 'alice'), session()))
  })

  it('members read the sessions; a stranger does not', async () => {
    await assertSucceeds(setDoc(ref('alice'), session()))
    await assertSucceeds(getDocs(collection(as('alice'), 'households', HID, 'sessions')))
    await assertFails(getDocs(collection(as('eve'), 'households', HID, 'sessions')))
    await assertFails(setDoc(ref('eve'), session()))
  })

  it('validates schema, sections, sizes and server time', async () => {
    await assertFails(setDoc(ref('alice'), session({ currentSectionId: 'pasillo-secreto' })))
    await assertFails(setDoc(ref('alice'), session({ done: -1 })))
    await assertFails(setDoc(ref('alice'), session({ total: 501 })))
    await assertFails(
      setDoc(ref('alice'), session({ assignedSections: ['panaderia', 'panaderia'] })),
    )
    await assertFails(setDoc(ref('alice'), session({ assignedSections: ['otra'] })))
    await assertFails(setDoc(ref('alice'), session({ updatedAt: T0 })))
    await assertFails(setDoc(ref('alice'), session({ extra: 1 })))
    await assertSucceeds(setDoc(ref('alice'), session({ currentSectionId: null })))
  })
})

describe('F2: templates', () => {
  const ref = (id = 'barbacoa') => doc(as('alice'), 'households', HID, 'templates', id)
  const items = [{ name: 'Carbón', qty: 2, unit: null }]

  it('a member creates, edits and deletes templates', async () => {
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa', items }))
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa de verano', items }))
    await assertSucceeds(deleteDoc(ref()))
  })

  it('validates name, number of products and fields', async () => {
    await assertFails(setDoc(ref(), { name: '', items }))
    await assertFails(setDoc(ref(), { name: 'x'.repeat(41), items }))
    await assertFails(setDoc(ref(), { name: 'Vacía', items: [] }))
    await assertFails(setDoc(ref(), { name: 'Enorme', items: Array(101).fill(items[0]) }))
    await assertFails(setDoc(ref(), { name: 'Rara', items: 'carbón' }))
    await assertFails(setDoc(ref(), { name: 'Barbacoa', items, extra: 1 }))
  })

  it('a stranger neither reads nor writes', async () => {
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa', items }))
    await assertFails(getDoc(doc(as('eve'), 'households', HID, 'templates', 'barbacoa')))
    await assertFails(
      setDoc(doc(as('eve'), 'households', HID, 'templates', 'x'), { name: 'x', items }),
    )
  })
})

describe('F2: gamification (meta/gamification)', () => {
  const ref = (uid = 'alice') => doc(as(uid), 'households', HID, 'meta', 'gamification')

  it('a member saves and reads their progress', async () => {
    await assertSucceeds(setDoc(ref(), GAMIFICATION))
    await assertSucceeds(getDoc(ref()))
    await assertSucceeds(setDoc(ref(), { ...GAMIFICATION, streak: 3, lastPerfectWeek: null }))
  })

  it('validates types, ranges and map sizes', async () => {
    await assertFails(setDoc(ref(), { ...GAMIFICATION, streak: -1 }))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, streak: 'tres' }))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, bestStreak: 10001 }))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, lastPerfectWeek: 'x'.repeat(13) }))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, unlocked: 'todo' }))
    const many = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`l${i}`, 1]))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, unlocked: many }))
    await assertFails(setDoc(ref(), { ...GAMIFICATION, extra: true }))
    const { unlocked: _omit, ...incomplete } = GAMIFICATION
    void _omit
    await assertFails(setDoc(ref(), incomplete))
  })

  it('a stranger neither reads nor writes', async () => {
    await assertFails(setDoc(ref('eve'), GAMIFICATION))
    await assertFails(getDoc(ref('eve')))
  })
})

describe('F2: delete my data', () => {
  const hogar = () => doc(as('alice'), 'households', HID)

  it('the last member can delete the household; with more people, not', async () => {
    await addBob()
    await assertFails(deleteDoc(hogar()))
    await assertFails(deleteDoc(doc(as('bob'), 'households', HID)))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'households', HID), { members: ['alice'] })
    })
    await assertSucceeds(deleteDoc(hogar()))
  })

  it('a stranger never deletes a household', async () => {
    await assertFails(deleteDoc(doc(as('eve'), 'households', HID)))
  })

  it('the history is only deleted when a single member is left', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'households', HID, 'trips', 'v1'), {
        storeId: 'principal',
        startedAt: T0,
        endedAt: T0,
        participants: ['alice'],
        sequence: [],
        missing: [],
        totalCents: 0,
      })
    })
    await addBob()
    const trips = doc(as('alice'), 'households', HID, 'trips', 'v1')
    await assertFails(deleteDoc(trips))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'households', HID), { members: ['alice'] })
    })
    await assertSucceeds(deleteDoc(trips))
    await assertFails(deleteDoc(doc(as('eve'), 'households', HID, 'trips', 'v1')))
  })

  it('a member lists their household invites to delete them; a stranger does not', async () => {
    const mine = query(collection(as('alice'), 'invites'), where('householdId', '==', HID))
    await assertSucceeds(getDocs(mine))
    const theirs = query(collection(as('eve'), 'invites'), where('householdId', '==', HID))
    await assertFails(getDocs(theirs))
    await assertFails(getDocs(collection(as('alice'), 'invites')))
  })
})

describe('F2: several stores', () => {
  it('a member creates, renames and deletes stores', async () => {
    const ref = doc(as('alice'), 'households', HID, 'stores', 'lidl')
    await assertSucceeds(setDoc(ref, { name: 'Lidl', sectionOrder: ['panaderia'] }))
    await assertSucceeds(updateDoc(ref, { name: 'Lidl del centro' }))
    await assertSucceeds(deleteDoc(ref))
  })

  it('clears prices and learned position of a deleted store without breaking the product', async () => {
    const ref = doc(as('alice'), 'households', HID, 'products', 'leche')
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'households', HID, 'products', 'leche'), {
        displayName: 'Leche',
        sectionId: 'lacteos-huevos',
        timesBought: 2,
        lastBoughtAt: T0,
        prices: { lidl: { lastCents: 90, prevCents: null, at: T0 } },
        rank: { lidl: 0.4 },
      })
    })
    await assertSucceeds(
      updateDoc(ref, { 'prices.lidl': deleteField(), 'rank.lidl': deleteField() }),
    )
  })

  it('saves the learned position in rank', async () => {
    const ref = doc(as('alice'), 'households', HID, 'products', 'pan')
    await assertSucceeds(
      setDoc(ref, {
        displayName: 'Pan',
        sectionId: 'panaderia',
        timesBought: 1,
        lastBoughtAt: serverTimestamp(),
        rank: { principal: 0.25 },
      }),
    )
  })
})
