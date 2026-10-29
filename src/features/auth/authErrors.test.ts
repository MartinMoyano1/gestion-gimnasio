import { describe, expect, test } from 'vitest'
import { authErrorMessage } from './authErrors'

describe('authErrorMessage', () => {
  test('traduce códigos conocidos de Firebase', () => {
    expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe('Email o contraseña incorrectos.')
    expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toBe('Ya existe una cuenta con ese email.')
    expect(authErrorMessage({ code: 'auth/weak-password' })).toBe('La contraseña debe tener al menos 6 caracteres.')
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toBe(
      'Sin conexión. Revisá tu internet e intentá de nuevo.',
    )
  })

  test('usa un mensaje genérico para códigos desconocidos', () => {
    expect(authErrorMessage({ code: 'auth/algo-raro' })).toBe('No pudimos completar la operación. Intentá de nuevo.')
  })

  test('tolera errores que no son objetos', () => {
    expect(authErrorMessage('boom')).toBe('No pudimos completar la operación. Intentá de nuevo.')
    expect(authErrorMessage(null)).toBe('No pudimos completar la operación. Intentá de nuevo.')
  })
})
