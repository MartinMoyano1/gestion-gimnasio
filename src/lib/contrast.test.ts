import { describe, expect, test } from 'vitest'
import { contrastRatio, hexToRgb, luminance } from './contrast'

describe('contraste WCAG', () => {
  test('hexToRgb convierte #rrggbb', () => {
    expect(hexToRgb('#ff5a1f')).toEqual([255, 90, 31])
    expect(hexToRgb('#000000')).toEqual([0, 0, 0])
  })

  test('hexToRgb rechaza formatos inválidos', () => {
    expect(() => hexToRgb('ff5a1f')).toThrow()
    expect(() => hexToRgb('#fff')).toThrow()
  })

  test('negro sobre blanco da 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
  })

  test('un color contra sí mismo da 1:1', () => {
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
  })

  test('es simétrico', () => {
    expect(contrastRatio('#ff5a1f', '#0b0d10')).toBeCloseTo(contrastRatio('#0b0d10', '#ff5a1f'), 10)
  })

  test('#777777 sobre blanco queda apenas por debajo de 4,5:1', () => {
    const ratio = contrastRatio('#777777', '#ffffff')
    expect(ratio).toBeGreaterThan(4.4)
    expect(ratio).toBeLessThan(4.5)
  })

  test('la luminancia del blanco es 1 y la del negro es 0', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 5)
    expect(luminance('#000000')).toBe(0)
  })
})
