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

/** Producto ya guardado (sin pasar por reglas) para probar actualizaciones. */
const seedItem = (over: Record<string, unknown> = {}) => ({
  ...validItem('alice', { addedAt: T0 }),
  ...over,
})

beforeEach(async () => {
  await env.clearFirestore()
  // Estado inicial: el hogar de Alice con una invitación válida y un producto.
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

/** Hace miembro a Bob sin pasar por las reglas. */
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

  it('un usuario puede crear su propio hogar', async () => {
    await assertSucceeds(setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob'])))
  })

  it('no se puede crear un hogar metiendo a otros', async () => {
    await assertFails(setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob', 'eve'])))
  })

  it('no se aceptan campos de más ni un nombre vacío o enorme', async () => {
    const ref = doc(as('bob'), 'households', 'hogar-bob')
    await assertFails(setDoc(ref, create(['bob'], { admin: true })))
    await assertFails(setDoc(ref, create(['bob'], { name: '' })))
    await assertFails(setDoc(ref, create(['bob'], { name: 'x'.repeat(61) })))
    await assertFails(setDoc(ref, create(['bob'], { createdAt: T0 })))
  })

  it('no se puede crear un hogar con un joinCode ya puesto', async () => {
    await assertFails(
      setDoc(doc(as('bob'), 'households', 'hogar-bob'), create(['bob'], { joinCode: CODE })),
    )
  })

  it('un no miembro no puede leer el hogar ni sus productos', async () => {
    await assertFails(getDoc(doc(as('bob'), 'households', HID)))
    await assertFails(getDoc(doc(as('bob'), 'households', HID, 'items', 'leche')))
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'items')))
  })

  it('sin sesión no se accede a nada', async () => {
    const anon = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(anon, 'households', HID)))
    await assertFails(getDoc(doc(anon, 'invites', CODE)))
  })

  it('un miembro cambia el nombre, pero no members ni createdAt', async () => {
    const ref = doc(as('alice'), 'households', HID)
    await assertSucceeds(updateDoc(ref, { name: 'Nuestra casa' }))
    await assertFails(updateDoc(ref, { name: '' }))
    await assertFails(updateDoc(ref, { members: ['alice', 'eve'] }))
    await assertFails(updateDoc(ref, { createdAt: serverTimestamp() }))
  })

  it('un hogar con más de un miembro no se borra', async () => {
    await addBob()
    await assertFails(deleteDoc(doc(as('alice'), 'households', HID)))
  })
})

describe('unirse con invitación', () => {
  it('con un código válido, Bob se une y ya puede leer la lista', async () => {
    const bob = as('bob')
    await assertSucceeds(
      updateDoc(doc(bob, 'households', HID), { members: arrayUnion('bob'), joinCode: CODE }),
    )
    await assertSucceeds(getDoc(doc(bob, 'households', HID, 'items', 'leche')))
  })

  it('con un código inválido no puede unirse', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), {
        members: arrayUnion('bob'),
        joinCode: 'codigo-falso',
      }),
    )
  })

  it('el código de otro hogar no sirve', async () => {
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

  it('no puede meter a otra persona en lugar de a sí mismo', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), { members: arrayUnion('eve'), joinCode: CODE }),
    )
  })

  it('al unirse no puede cambiar otros campos del hogar', async () => {
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), {
        members: arrayUnion('bob'),
        joinCode: CODE,
        name: 'Hackeado',
      }),
    )
  })

  it('un miembro no puede expulsar a otros cambiando members', async () => {
    await addBob()
    await assertFails(updateDoc(doc(as('bob'), 'households', HID), { members: ['bob'] }))
  })
})

describe('ficha de miembro', () => {
  const member = (over: Record<string, unknown> = {}) => ({
    displayName: 'Ana',
    color: '#d94f30',
    joinedAt: serverTimestamp(),
    ...over,
  })

  it('cada miembro crea y edita solo su ficha', async () => {
    await addBob()
    await assertSucceeds(setDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), member()))
    await assertSucceeds(
      updateDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), {
        displayName: 'Roberto',
        color: '#112233',
      }),
    )
  })

  it('no se puede crear ni editar la ficha de otro', async () => {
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

  it('valida nombre, color y no deja cambiar la fecha de ingreso', async () => {
    const ref = doc(as('alice'), 'households', HID, 'members', 'alice')
    await assertFails(setDoc(ref, member({ displayName: '' })))
    await assertFails(setDoc(ref, member({ displayName: 'x'.repeat(31) })))
    await assertFails(setDoc(ref, member({ color: 'rojo' })))
    await assertFails(setDoc(ref, member({ isAdmin: true })))
    await assertSucceeds(setDoc(ref, member()))
    await assertFails(updateDoc(ref, { joinedAt: Timestamp.fromMillis(5) }))
  })

  it('un no miembro no escribe ni lee fichas ni borra la de otro', async () => {
    await assertFails(setDoc(doc(as('bob'), 'households', HID, 'members', 'bob'), member()))
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'members')))
    await assertFails(deleteDoc(doc(as('bob'), 'households', HID, 'members', 'alice')))
  })

  it('cada miembro puede borrar solo su propia ficha (al salir del hogar)', async () => {
    await assertSucceeds(deleteDoc(doc(as('alice'), 'households', HID, 'members', 'alice')))
  })
})

describe('productos de la lista', () => {
  const item = (id: string) => doc(as('alice'), 'households', HID, 'items', id)

  it('un miembro lee y crea productos firmados con su uid', async () => {
    await assertSucceeds(getDoc(item('leche')))
    await assertSucceeds(setDoc(item('pan'), validItem('alice', { name: 'Pan', normName: 'pan' })))
  })

  it('no se puede crear a nombre de otro, ya tachado o con datos inválidos', async () => {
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

  it('al meter en el carro, el tachado se firma con la hora del servidor y el uid propio', async () => {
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

  it('no se puede tachar a nombre de otro ni con una hora inventada', async () => {
    await addBob()
    const ref = doc(as('bob'), 'households', HID, 'items', 'leche')
    await assertFails(
      updateDoc(ref, { status: 'cart', checkedAt: serverTimestamp(), checkedBy: 'alice' }),
    )
    await assertFails(updateDoc(ref, { status: 'cart', checkedAt: T0, checkedBy: 'bob' }))
    await assertFails(updateDoc(ref, { status: 'cart', checkedAt: null, checkedBy: null }))
  })

  it('"no hay" también se firma, y reabrir limpia la firma', async () => {
    const ref = item('leche')
    await assertSucceeds(
      updateDoc(ref, { status: 'missing', checkedAt: serverTimestamp(), checkedBy: 'alice' }),
    )
    await assertSucceeds(updateDoc(ref, { status: 'pending', checkedAt: null, checkedBy: null }))
    await assertFails(updateDoc(ref, { status: 'pending', checkedBy: 'alice' }))
  })

  it('editar un producto ya tachado no cambia quién lo tachó', async () => {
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

  it('no se cambian la autoría ni la fecha de alta', async () => {
    await assertFails(updateDoc(item('leche'), { addedBy: 'bob' }))
    await assertFails(updateDoc(item('leche'), { addedAt: serverTimestamp() }))
  })

  it('la actualización también valida los datos', async () => {
    await assertFails(updateDoc(item('leche'), { name: 'x'.repeat(500) }))
    await assertFails(updateDoc(item('leche'), { status: 'comprado' }))
    await assertFails(updateDoc(item('leche'), { qty: -3 }))
    await assertFails(updateDoc(item('leche'), { extra: 1 }))
  })

  it('un miembro borra productos; un extraño no puede nada', async () => {
    await assertSucceeds(deleteDoc(item('leche')))
    const eve = as('eve')
    const ref = doc(eve, 'households', HID, 'items', 'x')
    await assertFails(setDoc(ref, validItem('eve')))
    await assertFails(updateDoc(doc(eve, 'households', HID, 'items', 'leche'), { note: 'x' }))
    await assertFails(deleteDoc(doc(eve, 'households', HID, 'items', 'leche')))
  })
})

describe('tiendas, memoria de productos y compras', () => {
  const ORDER = ['frutas-verduras', 'panaderia', 'congelados']

  it('guarda una tienda con su orden de secciones', async () => {
    const ref = doc(as('alice'), 'households', HID, 'stores', 'principal')
    await assertSucceeds(setDoc(ref, { name: 'Mi súper', sectionOrder: ORDER }))
    await assertFails(
      setDoc(ref, { name: 'Mi súper', sectionOrder: ['frutas-verduras', 'frutas-verduras'] }),
    )
    await assertFails(setDoc(ref, { name: 'Mi súper', sectionOrder: ['pasillo-secreto'] }))
    await assertFails(setDoc(ref, { name: '', sectionOrder: ORDER }))
    await assertFails(setDoc(ref, { name: 'Mi súper', sectionOrder: ORDER, extra: 1 }))
  })

  it('guarda la memoria de un producto y rechaza datos inválidos', async () => {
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

  it('guarda una compra terminada; las compras no se borran ni se reescriben', async () => {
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
    // Con más miembros en el hogar, el historial no se borra.
    await addBob()
    await assertFails(deleteDoc(ref))
    await assertFails(setDoc(ref, { storeId: 'principal' }))
    // Ni siquiera con datos válidos: el historial no se puede reescribir.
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

  it('un extraño no lee ni escribe en ninguna', async () => {
    const eve = as('eve')
    await assertFails(
      setDoc(doc(eve, 'households', HID, 'stores', 's'), { name: 'x', sectionOrder: [] }),
    )
    await assertFails(getDocs(collection(eve, 'households', HID, 'trips')))
  })
})

describe('invitaciones', () => {
  const invite = (uid: string, over: Record<string, unknown> = {}) => ({
    householdId: HID,
    householdName: 'Casa',
    createdBy: uid,
    inviterName: 'Ana',
    createdAt: serverTimestamp(),
    ...over,
  })

  it('solo un miembro crea invitaciones de su hogar', async () => {
    await assertSucceeds(
      setDoc(doc(as('alice'), 'invites', 'nuevo-codigo-largo-1'), invite('alice')),
    )
    await assertFails(setDoc(doc(as('bob'), 'invites', 'otro-codigo-largo-22'), invite('bob')))
  })

  it('no se firman a nombre de otro, ni con códigos cortos ni con campos de más', async () => {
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

  it('exige los nombres del hogar y de quien invita, con longitud acotada', async () => {
    const ref = doc(as('alice'), 'invites', 'nuevo-codigo-largo-1')
    await assertFails(setDoc(ref, invite('alice', { householdName: '' })))
    await assertFails(setDoc(ref, invite('alice', { inviterName: 'x'.repeat(31) })))
    await assertFails(
      setDoc(ref, { householdId: HID, createdBy: 'alice', createdAt: serverTimestamp() }),
    )
  })

  it('con sesión se puede leer una invitación por su código, pero no listarlas', async () => {
    await assertSucceeds(getDoc(doc(as('bob'), 'invites', CODE)))
    await assertFails(getDocs(collection(as('bob'), 'invites')))
  })

  it('no se editan; solo un miembro las borra', async () => {
    await assertFails(updateDoc(doc(as('alice'), 'invites', CODE), { createdBy: 'bob' }))
    await assertFails(deleteDoc(doc(as('bob'), 'invites', CODE)))
    await assertSucceeds(deleteDoc(doc(as('alice'), 'invites', CODE)))
  })
})

describe('caducidad de invitaciones', () => {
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

  it('una invitación de 6 días aún sirve para leerla y para unirse', async () => {
    await seedInvite(EXPIRED, 6 * DAY)
    await assertSucceeds(getDoc(doc(as('bob'), 'invites', EXPIRED)))
    await assertSucceeds(join(EXPIRED))
  })

  it('una invitación de más de 7 días no se puede leer ni usar para unirse', async () => {
    await seedInvite(EXPIRED, 8 * DAY)
    await assertFails(getDoc(doc(as('bob'), 'invites', EXPIRED)))
    await assertFails(join(EXPIRED))
  })

  it('la invitación vigente de otro código sigue sirviendo', async () => {
    await seedInvite(EXPIRED, 8 * DAY)
    await assertSucceeds(join(CODE))
  })
})

describe('salir del hogar', () => {
  const leave = (uid: string, members: string[]) =>
    updateDoc(doc(as(uid), 'households', HID), { members })

  it('un miembro se quita a sí mismo y borra su ficha en el mismo lote', async () => {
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
    // Ya no es miembro: no lee la lista.
    await assertFails(getDocs(collection(as('bob'), 'households', HID, 'items')))
  })

  it('no se puede echar a otro miembro ni borrar su ficha', async () => {
    await addBob()
    await assertFails(leave('alice', ['alice']))
    await assertFails(deleteDoc(doc(as('alice'), 'households', HID, 'members', 'bob')))
  })

  it('el último miembro no puede dejar el hogar vacío', async () => {
    await assertFails(leave('alice', []))
  })

  it('al salir no se puede cambiar nada más (nombre, joinCode…)', async () => {
    await addBob()
    await assertFails(
      updateDoc(doc(as('bob'), 'households', HID), { members: ['alice'], name: 'Mío' }),
    )
    await assertFails(updateDoc(doc(as('bob'), 'households', HID), { members: ['bob', 'eve'] }))
  })

  it('un extraño no puede "salir" de un hogar ajeno', async () => {
    await assertFails(leave('eve', ['alice']))
  })
})

describe('lotes grandes', () => {
  it('un miembro importa 60 productos de golpe (lista pegada)', async () => {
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

  it('un lote con un solo producto inválido se rechaza entero', async () => {
    const db = as('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'households', HID, 'items', 'ok'), validItem('alice'))
    batch.set(doc(db, 'households', HID, 'items', 'mal'), validItem('alice', { qty: 500 }))
    await assertFails(batch.commit())
  })
})

describe('lo que no está en el modelo está denegado', () => {
  it('ni subcolecciones desconocidas ni documentos sueltos en meta', async () => {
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

describe('F2: campos nuevos de las compras', () => {
  const ref = () => doc(as('alice'), 'households', HID, 'trips', 'v2')

  it('acepta presupuesto, puntuación, vueltas atrás y olvidos', async () => {
    await assertSucceeds(
      setDoc(ref(), trip({ budgetCents: 6000, score: 92, backtracks: 1, forgotten: 0 })),
    )
  })

  it('rechaza valores fuera de rango o de otro tipo', async () => {
    await assertFails(setDoc(ref(), trip({ budgetCents: -1 })))
    await assertFails(setDoc(ref(), trip({ budgetCents: 1.5 })))
    await assertFails(setDoc(ref(), trip({ score: 101 })))
    await assertFails(setDoc(ref(), trip({ score: -3 })))
    await assertFails(setDoc(ref(), trip({ backtracks: 501 })))
    await assertFails(setDoc(ref(), trip({ forgotten: 'ninguno' })))
    await assertFails(setDoc(ref(), trip({ extra: true })))
  })
})

describe('F2: cantidades parciales (qtyInCart)', () => {
  const ref = () => doc(as('alice'), 'households', HID, 'items', 'leche')
  const toCart = (extra: Record<string, unknown>) => ({
    ...seedItem(),
    status: 'cart',
    priceCents: 115,
    checkedAt: serverTimestamp(),
    checkedBy: 'alice',
    ...extra,
  })

  it('se puede meter al carro menos de lo pedido, nunca más', async () => {
    // El producto de la semilla pide 2.
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 1 })))
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 2 })))
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: 0 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: 3 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: -1 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: 1.5 })))
    await assertFails(setDoc(ref(), toCart({ qtyInCart: '1' })))
  })

  it('sin cantidad pedida, como mucho una unidad', async () => {
    await assertSucceeds(setDoc(ref(), toCart({ qty: null, qtyInCart: 1 })))
    await assertFails(setDoc(ref(), toCart({ qty: null, qtyInCart: 2 })))
  })

  it('qtyInCart puede ser null o no estar (productos anteriores a la F2)', async () => {
    await assertSucceeds(setDoc(ref(), toCart({ qtyInCart: null })))
    await assertSucceeds(setDoc(ref(), toCart({})))
  })

  it('al crear un producto nuevo se acepta null y se rechaza un valor inválido', async () => {
    const created = doc(as('alice'), 'households', HID, 'items', 'nuevo')
    await assertSucceeds(setDoc(created, validItem('alice', { qtyInCart: null })))
    await assertFails(setDoc(created, validItem('alice', { qtyInCart: 9 })))
  })
})

describe('F2: presencia en vivo (sessions)', () => {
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

  it('cada miembro escribe y borra la suya', async () => {
    await assertSucceeds(setDoc(ref('alice'), session()))
    await assertSucceeds(setDoc(ref('alice'), session({ done: 6 })))
    await assertSucceeds(deleteDoc(ref('alice')))
  })

  it('nadie escribe la sesión de otro, salvo repartir secciones a un miembro', async () => {
    await addBob()
    await assertSucceeds(setDoc(ref('alice'), session()))
    // Bob no puede crear ni reescribir la de Alice…
    await assertFails(setDoc(ref('alice', 'bob'), session({ done: 1 })))
    await assertFails(updateDoc(ref('alice', 'bob'), { done: 12, updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(ref('alice', 'bob')))
    // …pero sí repartirle secciones.
    await assertSucceeds(
      updateDoc(ref('alice', 'bob'), {
        assignedSections: ['frutas-verduras', 'panaderia'],
        updatedAt: serverTimestamp(),
      }),
    )
    // Y no se puede crear la sesión de otro aunque sea para repartir.
    await assertFails(setDoc(ref('bob', 'alice'), session()))
  })

  it('los miembros leen las sesiones; un extraño no', async () => {
    await assertSucceeds(setDoc(ref('alice'), session()))
    await assertSucceeds(getDocs(collection(as('alice'), 'households', HID, 'sessions')))
    await assertFails(getDocs(collection(as('eve'), 'households', HID, 'sessions')))
    await assertFails(setDoc(ref('eve'), session()))
  })

  it('valida esquema, secciones, tamaños y hora del servidor', async () => {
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

describe('F2: plantillas', () => {
  const ref = (id = 'barbacoa') => doc(as('alice'), 'households', HID, 'templates', id)
  const items = [{ name: 'Carbón', qty: 2, unit: null }]

  it('un miembro crea, edita y borra plantillas', async () => {
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa', items }))
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa de verano', items }))
    await assertSucceeds(deleteDoc(ref()))
  })

  it('valida nombre, número de productos y campos', async () => {
    await assertFails(setDoc(ref(), { name: '', items }))
    await assertFails(setDoc(ref(), { name: 'x'.repeat(41), items }))
    await assertFails(setDoc(ref(), { name: 'Vacía', items: [] }))
    await assertFails(setDoc(ref(), { name: 'Enorme', items: Array(101).fill(items[0]) }))
    await assertFails(setDoc(ref(), { name: 'Rara', items: 'carbón' }))
    await assertFails(setDoc(ref(), { name: 'Barbacoa', items, extra: 1 }))
  })

  it('un extraño no lee ni escribe', async () => {
    await assertSucceeds(setDoc(ref(), { name: 'Barbacoa', items }))
    await assertFails(getDoc(doc(as('eve'), 'households', HID, 'templates', 'barbacoa')))
    await assertFails(
      setDoc(doc(as('eve'), 'households', HID, 'templates', 'x'), { name: 'x', items }),
    )
  })
})

describe('F2: gamificación (meta/gamification)', () => {
  const ref = (uid = 'alice') => doc(as(uid), 'households', HID, 'meta', 'gamification')

  it('un miembro guarda y lee su progreso', async () => {
    await assertSucceeds(setDoc(ref(), GAMIFICATION))
    await assertSucceeds(getDoc(ref()))
    await assertSucceeds(setDoc(ref(), { ...GAMIFICATION, streak: 3, lastPerfectWeek: null }))
  })

  it('valida tipos, rangos y tamaños de los mapas', async () => {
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

  it('un extraño no lee ni escribe', async () => {
    await assertFails(setDoc(ref('eve'), GAMIFICATION))
    await assertFails(getDoc(ref('eve')))
  })
})

describe('F2: borrar mis datos', () => {
  const hogar = () => doc(as('alice'), 'households', HID)

  it('el último miembro puede borrar el hogar; con más gente, no', async () => {
    await addBob()
    await assertFails(deleteDoc(hogar()))
    await assertFails(deleteDoc(doc(as('bob'), 'households', HID)))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'households', HID), { members: ['alice'] })
    })
    await assertSucceeds(deleteDoc(hogar()))
  })

  it('un extraño nunca borra un hogar', async () => {
    await assertFails(deleteDoc(doc(as('eve'), 'households', HID)))
  })

  it('el historial solo se borra cuando queda un único miembro', async () => {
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

  it('un miembro lista las invitaciones de su hogar para borrarlas; un extraño no', async () => {
    const mine = query(collection(as('alice'), 'invites'), where('householdId', '==', HID))
    await assertSucceeds(getDocs(mine))
    const theirs = query(collection(as('eve'), 'invites'), where('householdId', '==', HID))
    await assertFails(getDocs(theirs))
    await assertFails(getDocs(collection(as('alice'), 'invites')))
  })
})

describe('F2: varias tiendas', () => {
  it('un miembro crea, renombra y borra tiendas', async () => {
    const ref = doc(as('alice'), 'households', HID, 'stores', 'lidl')
    await assertSucceeds(setDoc(ref, { name: 'Lidl', sectionOrder: ['panaderia'] }))
    await assertSucceeds(updateDoc(ref, { name: 'Lidl del centro' }))
    await assertSucceeds(deleteDoc(ref))
  })

  it('limpia precios y posición aprendida de una tienda borrada sin romper el producto', async () => {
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

  it('guarda la posición aprendida en rank', async () => {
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
