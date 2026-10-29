import { describe, expect, test } from 'vitest'
import { parseGymForm } from './gymForm'

const valid = { name: 'Fuerza Total', monthlyFee: '20000', reminderDays: '7' }

describe('parseGymForm', () => {
  test('acepta datos válidos y los convierte a números', () => {
    expect(parseGymForm(valid)).toEqual({
      ok: true,
      value: { name: 'Fuerza Total', monthlyFee: 20000, reminderDays: 7 },
    })
  })

  test('recorta espacios del nombre', () => {
    const result = parseGymForm({ ...valid, name: '  Fuerza Total  ' })
    expect(result.ok && result.value.name).toBe('Fuerza Total')
  })

  test('rechaza un nombre demasiado corto', () => {
    const result = parseGymForm({ ...valid, name: 'A' })
    expect(result).toEqual({ ok: false, errors: { name: 'El nombre debe tener entre 2 y 60 caracteres.' } })
  })

  test('rechaza una cuota vacía', () => {
    const result = parseGymForm({ ...valid, monthlyFee: '' })
    expect(result.ok).toBe(false)
    expect(!result.ok && result.errors.monthlyFee).toBeDefined()
  })

  test('rechaza una cuota negativa o no numérica', () => {
    expect(parseGymForm({ ...valid, monthlyFee: '-5' }).ok).toBe(false)
    expect(parseGymForm({ ...valid, monthlyFee: 'abc' }).ok).toBe(false)
  })

  test('acepta cuota cero', () => {
    expect(parseGymForm({ ...valid, monthlyFee: '0' }).ok).toBe(true)
  })

  test('rechaza días de aviso fuera de rango o no enteros', () => {
    expect(parseGymForm({ ...valid, reminderDays: '31' }).ok).toBe(false)
    expect(parseGymForm({ ...valid, reminderDays: '2.5' }).ok).toBe(false)
    expect(parseGymForm({ ...valid, reminderDays: '' }).ok).toBe(false)
  })

  test('informa todos los errores a la vez', () => {
    const result = parseGymForm({ name: '', monthlyFee: '', reminderDays: '' })
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['monthlyFee', 'name', 'reminderDays'])
  })
})
