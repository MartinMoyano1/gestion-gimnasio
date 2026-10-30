import { describe, expect, test } from 'vitest'
import { navFor } from './navigation'

describe('navFor', () => {
  test('el dueño tiene 4 entradas en orden, con el contador en Solicitudes', () => {
    const nav = navFor('owner', { pending: 3 })
    expect(nav?.label).toBe('Panel del dueño')
    expect(nav?.items.map((i) => [i.label, i.to])).toEqual([
      ['Panel', '/admin'],
      ['Solicitudes', '/admin/solicitudes'],
      ['Alumnos', '/admin/alumnos'],
      ['Ajustes', '/admin/configuracion'],
    ])
    expect(nav?.items.find((i) => i.label === 'Solicitudes')?.badge).toBe(3)
    expect(nav?.items.filter((i) => i.badge !== undefined)).toHaveLength(1)
  })

  test('"Panel" coincide solo con su ruta exacta (end)', () => {
    const nav = navFor('owner', { pending: 0 })
    expect(nav?.items[0].end).toBe(true)
  })

  test('el alumno tiene una sola entrada: Inicio', () => {
    const nav = navFor('member', { pending: 0 })
    expect(nav?.label).toBe('Menú principal')
    expect(nav?.items.map((i) => [i.label, i.to])).toEqual([['Inicio', '/alumno']])
  })

  test('sin gimnasio activo (onboarding, pendiente, bloqueado) no hay navegación', () => {
    expect(navFor('onboarding', { pending: 0 })).toBeNull()
    expect(navFor('pending', { pending: 0 })).toBeNull()
    expect(navFor('blocked', { pending: 0 })).toBeNull()
  })
})
