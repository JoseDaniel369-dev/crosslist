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
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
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

  it('nadie borra un hogar', async () => {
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
  it('ni subcolecciones desconocidas ni las de F2 todavía', async () => {
    await assertFails(setDoc(doc(as('alice'), 'households', HID, 'secretos', 'x'), { a: 1 }))
    await assertFails(setDoc(doc(as('alice'), 'households', HID, 'sessions', 'alice'), { a: 1 }))
    await assertFails(setDoc(doc(as('alice'), 'usuarios', 'alice'), { a: 1 }))
  })
})
