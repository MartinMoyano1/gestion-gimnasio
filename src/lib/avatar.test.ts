import { describe, expect, test } from 'vitest'
import { avatarColor, initials } from './avatar'
import { contrastRatio } from './contrast'

describe('initials', () => {
  test('toma la primera letra del primer y del último nombre', () => {
    expect(initials('Lucía Pérez')).toBe('LP')
    expect(initials('ana maría gómez')).toBe('AG')
  })

  test('ignora espacios de más', () => {
    expect(initials('   ana    gómez  ')).toBe('AG')
  })

  test('con una sola palabra devuelve una sola letra', () => {
    expect(initials('Martín')).toBe('M')
  })

  test('con nombre vacío devuelve un signo de pregunta', () => {
    expect(initials('')).toBe('?')
    expect(initials('    ')).toBe('?')
  })

  test('no parte emojis ni caracteres fuera del plano básico', () => {
    expect(initials('😀 Smile')).toBe('😀S')
  })
})

describe('avatarColor', () => {
  test('devuelve siempre el mismo color para el mismo nombre', () => {
    expect(avatarColor('Lucía Pérez')).toEqual(avatarColor('Lucía Pérez'))
  })

  test('no distingue mayúsculas ni espacios de los bordes', () => {
    expect(avatarColor('  LUCÍA PÉREZ ')).toEqual(avatarColor('lucía pérez'))
  })

  test('reparte los nombres entre varios colores de la paleta', () => {
    const names = ['Ana', 'Beto', 'Carla', 'Diego', 'Elena', 'Fede', 'Gabi', 'Hugo', 'Inés', 'Juan', 'Kira', 'Lara']
    const distinct = new Set(names.map((name) => avatarColor(name).background))
    expect(distinct.size).toBeGreaterThanOrEqual(3)
  })

  test('todos los colores de la paleta tienen contraste de texto >= 4,5:1', () => {
    const names = Array.from({ length: 60 }, (_, i) => `Alumno ${i}`)
    for (const name of names) {
      const { background, foreground } = avatarColor(name)
      expect(contrastRatio(foreground, background), `${name}: ${foreground} sobre ${background}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
