import { describe, expect, test } from 'vitest'
import type { Gym } from '@/lib/types'
import { filterGyms } from './gymSearch'

const gym = (id: string, name: string): Gym => ({
  id,
  name,
  ownerUid: 'u',
  monthlyFee: 1000,
  currency: 'ARS',
  reminderDays: 7,
})

const gyms = [gym('1', 'Fuerza Máxima'), gym('2', 'Ñandú Fitness'), gym('3', 'Box Central')]

describe('filterGyms', () => {
  test('con búsqueda vacía devuelve todos', () => {
    expect(filterGyms(gyms, '   ')).toEqual(gyms)
  })

  test('ignora mayúsculas', () => {
    expect(filterGyms(gyms, 'BOX').map((g) => g.id)).toEqual(['3'])
  })

  test('ignora acentos y eñes', () => {
    expect(filterGyms(gyms, 'maxima').map((g) => g.id)).toEqual(['1'])
    expect(filterGyms(gyms, 'nandu').map((g) => g.id)).toEqual(['2'])
  })

  test('sin coincidencias devuelve lista vacía', () => {
    expect(filterGyms(gyms, 'yoga')).toEqual([])
  })
})
