import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { arrayUnion, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const HID = 'hogar-alice'
const CODE = 'codigo-largo-y-aleatorio-123'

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

beforeEach(async () => {
  await env.clearFirestore()
  // Estado inicial: el hogar de Alice con una invitación válida.
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'households', HID), { name: 'Casa', members: ['alice'], createdAt: 0 })
    await setDoc(doc(db, 'invites', CODE), { householdId: HID, createdBy: 'alice', createdAt: 0 })
  })
})

const as = (uid: string) => env.authenticatedContext(uid).firestore()

describe('households', () => {
  it('un usuario puede crear su propio hogar', async () => {
    await assertSucceeds(
      setDoc(doc(as('bob'), 'households', 'hogar-bob'), { name: 'Bob', members: ['bob'] }),
    )
  })

  it('no se puede crear un hogar metiendo a otros', async () => {
    await assertFails(
      setDoc(doc(as('bob'), 'households', 'hogar-bob'), { name: 'Bob', members: ['bob', 'eve'] }),
    )
  })

  it('un no miembro no puede leer el hogar ni sus productos', async () => {
    await assertFails(getDoc(doc(as('bob'), 'households', HID)))
    await assertFails(getDoc(doc(as('bob'), 'households', HID, 'items', 'leche')))
  })

  it('un miembro lee y escribe productos', async () => {
    const ref = doc(as('alice'), 'households', HID, 'items', 'leche')
    await assertSucceeds(setDoc(ref, { name: 'Leche', status: 'pending' }))
    await assertSucceeds(getDoc(ref))
  })

  it('sin sesión no se accede a nada', async () => {
    const anon = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(anon, 'households', HID)))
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
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'households', HID), { members: ['alice', 'bob'] })
    })
    await assertFails(updateDoc(doc(as('bob'), 'households', HID), { members: ['bob'] }))
  })
})

describe('invites', () => {
  it('solo un miembro crea invitaciones de su hogar', async () => {
    const data = { householdId: HID, createdBy: 'alice', createdAt: 0 }
    await assertSucceeds(setDoc(doc(as('alice'), 'invites', 'nuevo-codigo'), data))
    await assertFails(
      setDoc(doc(as('bob'), 'invites', 'otro-codigo'), { ...data, createdBy: 'bob' }),
    )
  })
})
