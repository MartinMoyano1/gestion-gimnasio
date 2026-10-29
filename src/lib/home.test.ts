import { describe, expect, test } from 'vitest'
import { resolveHome } from './home'

const none = { ownedGymIds: [], memberships: [], preferredGymId: null }

describe('resolveHome', () => {
  test('sin gimnasios ni solicitudes va a onboarding', () => {
    expect(resolveHome(none)).toEqual({ kind: 'onboarding' })
  })

  test('dueño de un gimnasio entra como owner', () => {
    expect(resolveHome({ ...none, ownedGymIds: ['g1'] })).toEqual({ kind: 'owner', gymId: 'g1' })
  })

  test('ser dueño tiene prioridad sobre ser alumno activo en otro gimnasio', () => {
    const result = resolveHome({
      ...none,
      ownedGymIds: ['g1'],
      memberships: [{ gymId: 'g2', status: 'active' }],
    })
    expect(result).toEqual({ kind: 'owner', gymId: 'g1' })
  })

  test('membresía activa entra como member', () => {
    const result = resolveHome({ ...none, memberships: [{ gymId: 'g2', status: 'active' }] })
    expect(result).toEqual({ kind: 'member', gymId: 'g2' })
  })

  test('una membresía activa tiene prioridad sobre una pendiente', () => {
    const result = resolveHome({
      ...none,
      memberships: [
        { gymId: 'g1', status: 'pending' },
        { gymId: 'g2', status: 'active' },
      ],
    })
    expect(result).toEqual({ kind: 'member', gymId: 'g2' })
  })

  test('con solo una solicitud pendiente va a pending', () => {
    const result = resolveHome({ ...none, memberships: [{ gymId: 'g1', status: 'pending' }] })
    expect(result).toEqual({ kind: 'pending', gymId: 'g1' })
  })

  test('una solicitud rechazada queda bloqueada', () => {
    const result = resolveHome({ ...none, memberships: [{ gymId: 'g1', status: 'rejected' }] })
    expect(result).toEqual({ kind: 'blocked', gymId: 'g1', status: 'rejected' })
  })

  test('una membresía inactiva queda bloqueada', () => {
    const result = resolveHome({ ...none, memberships: [{ gymId: 'g1', status: 'inactive' }] })
    expect(result).toEqual({ kind: 'blocked', gymId: 'g1', status: 'inactive' })
  })

  test('respeta el gimnasio preferido si el usuario pertenece a él', () => {
    const result = resolveHome({
      ownedGymIds: ['g1'],
      memberships: [{ gymId: 'g2', status: 'active' }],
      preferredGymId: 'g2',
    })
    expect(result).toEqual({ kind: 'member', gymId: 'g2' })
  })

  test('respeta el preferido aunque esté pendiente', () => {
    const result = resolveHome({
      ownedGymIds: [],
      memberships: [
        { gymId: 'g1', status: 'active' },
        { gymId: 'g2', status: 'pending' },
      ],
      preferredGymId: 'g2',
    })
    expect(result).toEqual({ kind: 'pending', gymId: 'g2' })
  })

  test('ignora un preferido al que el usuario ya no pertenece', () => {
    const result = resolveHome({
      ownedGymIds: ['g1'],
      memberships: [],
      preferredGymId: 'g-borrado',
    })
    expect(result).toEqual({ kind: 'owner', gymId: 'g1' })
  })
})
