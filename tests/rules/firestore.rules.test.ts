import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gimnasio',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  })
})

afterAll(async () => {
  await env.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
})

const dbOf = (uid: string) => env.authenticatedContext(uid).firestore()
const anonDb = () => env.unauthenticatedContext().firestore()

async function seedGym(gymId: string, ownerUid: string) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'gyms', gymId), {
      name: `Gym ${gymId}`,
      ownerUid,
      monthlyFee: 20000,
      currency: 'ARS',
      reminderDays: 7,
      createdAt: Timestamp.now(),
    })
  })
}

async function seedMember(gymId: string, uid: string, status = 'pending') {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'gyms', gymId, 'members', uid), {
      uid,
      status,
      displayName: uid,
      email: `${uid}@test.com`,
      photoURL: null,
      joinedAt: Timestamp.now(),
      paidUntil: null,
    })
  })
}

const newGym = (ownerUid: string, overrides: Record<string, unknown> = {}) => ({
  name: 'Gimnasio Nuevo',
  ownerUid,
  monthlyFee: 15000,
  currency: 'ARS',
  reminderDays: 7,
  createdAt: serverTimestamp(),
  ...overrides,
})

const newMember = (uid: string, overrides: Record<string, unknown> = {}) => ({
  uid,
  status: 'pending',
  displayName: 'Ana',
  email: 'ana@test.com',
  photoURL: null,
  joinedAt: serverTimestamp(),
  paidUntil: null,
  ...overrides,
})

describe('gyms', () => {
  test('sin sesión no se puede leer un gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(getDoc(doc(anonDb(), 'gyms', 'g1')))
  })

  test('con sesión se puede leer y listar gimnasios', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(getDoc(doc(dbOf('ana'), 'gyms', 'g1')))
    await assertSucceeds(getDocs(collection(dbOf('ana'), 'gyms')))
  })

  test('se puede crear un gimnasio a nombre propio', async () => {
    await assertSucceeds(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a')))
  })

  test('no se puede crear un gimnasio a nombre de otro usuario', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('otro')))
  })

  test('rechaza una cuota negativa', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { monthlyFee: -1 })))
  })

  test('rechaza campos que no existen en el modelo', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { isAdmin: true })))
  })

  test('rechaza un createdAt que no es la hora del servidor', async () => {
    await assertFails(
      setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { createdAt: Timestamp.now() })),
    )
  })

  test('el dueño puede editar su gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { name: 'Otro nombre', monthlyFee: 25000 }))
  })

  test('otro usuario no puede editar el gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-b'), 'gyms', 'g1'), { monthlyFee: 1 }))
  })

  test('el dueño no puede transferir el gimnasio cambiando ownerUid', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { ownerUid: 'ana' }))
  })

  test('el dueño no puede guardar datos inválidos', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { reminderDays: 99 }))
  })

  test('nadie puede borrar un gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(deleteDoc(doc(dbOf('owner-a'), 'gyms', 'g1')))
  })
})

describe('members: alta de solicitud', () => {
  test('el alumno puede pedir unirse con estado pending', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana')))
  })

  test('no se puede pedir unirse a un gimnasio que no existe', async () => {
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'nope', 'members', 'ana'), newMember('ana')))
  })

  test('no se puede crear la solicitud ya aprobada', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { status: 'active' })),
    )
  })

  test('no se puede crear la solicitud con una fecha de pago', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(
        doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'),
        newMember('ana', { paidUntil: Timestamp.fromDate(new Date('2030-01-01')) }),
      ),
    )
  })

  test('no se puede crear la solicitud en nombre de otro usuario', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'beto'), newMember('beto')))
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('beto')))
  })

  test('no se pueden agregar campos extra', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { role: 'owner' })),
    )
  })

  test('joinedAt debe ser la hora del servidor', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { joinedAt: Timestamp.now() })),
    )
  })
})

describe('members: lectura', () => {
  test('el alumno lee su propia membresía', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(getDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('un alumno no lee la membresía de otro', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'beto')
    await assertFails(getDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'beto')))
  })

  test('un alumno no puede listar todos los miembros del gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(getDocs(collection(dbOf('ana'), 'gyms', 'g1', 'members')))
  })

  test('el dueño lee y lista los miembros de su gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(getDocs(collection(dbOf('owner-a'), 'gyms', 'g1', 'members')))
    await assertSucceeds(getDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el dueño de otro gimnasio no ve los miembros', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await assertFails(getDocs(collection(dbOf('owner-b'), 'gyms', 'g1', 'members')))
    await assertFails(getDoc(doc(dbOf('owner-b'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('collectionGroup: cada usuario solo consulta sus propias membresías', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await seedMember('g2', 'ana')
    await seedMember('g1', 'beto')
    const db = dbOf('ana')
    await assertSucceeds(getDocs(query(collectionGroup(db, 'members'), where('uid', '==', 'ana'))))
    await assertFails(getDocs(query(collectionGroup(db, 'members'), where('uid', '==', 'beto'))))
    await assertFails(getDocs(collectionGroup(db, 'members')))
  })
})

describe('members: modificación', () => {
  test('el alumno no puede aprobarse a sí mismo', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
  })

  test('el alumno no puede cambiar su fecha de vencimiento', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertFails(
      updateDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), {
        paidUntil: Timestamp.fromDate(new Date('2099-01-01')),
      }),
    )
  })

  test('un alumno rechazado no puede volver a pedir ingreso', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'rejected')
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana')))
  })

  test('el alumno puede cancelar su solicitud mientras está pendiente', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'pending')
    await assertSucceeds(deleteDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el alumno no puede borrar una membresía activa', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertFails(deleteDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el dueño puede aceptar y rechazar solicitudes', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'rejected' }))
  })

  test('el dueño puede registrar la fecha de vencimiento', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertSucceeds(
      updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), {
        paidUntil: Timestamp.fromDate(new Date('2030-01-31')),
      }),
    )
  })

  test('el dueño no puede alterar los datos personales del alumno', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { displayName: 'Otro' }))
  })

  test('el dueño no puede usar un estado inventado', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'banned' }))
  })

  test('el dueño de otro gimnasio no puede aceptar solicitudes ajenas', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-b'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
  })
})
