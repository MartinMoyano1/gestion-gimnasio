import { describe, expect, test } from 'vitest'
import css from '@/index.css?raw'
import { contrastRatio } from './contrast'

function rootTokens(): Record<string, string> {
  const block = /:root\s*\{([\s\S]*?)\}/.exec(css)?.[1] ?? ''
  const tokens: Record<string, string> = {}
  for (const match of block.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2]
  }
  return tokens
}

const tokens = rootTokens()

// [texto o control, fondo, contraste mínimo]: 4,5 para texto normal, 3 para controles
const pairs: Array<[string, string, number]> = [
  ['foreground', 'background', 4.5],
  ['card-foreground', 'card', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['muted-foreground', 'card', 4.5],
  ['muted-foreground', 'secondary', 4.5],
  ['primary', 'background', 4.5],
  ['primary', 'card', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['destructive', 'background', 4.5],
  ['destructive', 'card', 4.5],
  ['success', 'background', 4.5],
  ['warning', 'background', 4.5],
  ['danger', 'background', 4.5],
  ['input', 'background', 3],
  ['input', 'card', 3],
  ['ring', 'background', 3],
  ['ring', 'card', 3],
]

describe('tema oscuro', () => {
  test('define todos los colores que se verifican', () => {
    for (const [foreground, background] of pairs) {
      expect(tokens[foreground], `falta --${foreground}`).toBeDefined()
      expect(tokens[background], `falta --${background}`).toBeDefined()
    }
  })

  test.each(pairs)('--%s sobre --%s cumple el contraste mínimo de %s:1', (foreground, background, minimum) => {
    expect(contrastRatio(tokens[foreground], tokens[background])).toBeGreaterThanOrEqual(minimum)
  })

  test('usa la paleta acordada para el fondo y el color primario', () => {
    expect(tokens.background).toBe('#0b0d10')
    expect(tokens.primary).toBe('#ff5a1f')
    expect(tokens.card).toBe('#14171c')
  })

  test('no existe un tema claro (bloque .dark)', () => {
    expect(css).not.toMatch(/\.dark\s*\{/)
  })

  test('solo se empaqueta el subconjunto latino de las fuentes', () => {
    expect(css).toContain('archivo-latin-wdth-normal.woff2')
    expect(css).toContain('geist-latin-wght-normal.woff2')
    expect(css).not.toContain('latin-ext')
    expect(css).not.toContain('cyrillic')
    expect(css).not.toContain('vietnamese')
  })
})
