export interface AvatarColor {
  background: string
  foreground: string
}

// Tonos oscuros con texto claro; todos superan 4,5:1 de contraste.
const PALETTE: AvatarColor[] = [
  { background: '#3a1d12', foreground: '#ff8a5c' }, // naranja
  { background: '#3a2a0e', foreground: '#fbbf24' }, // ámbar
  { background: '#3a1420', foreground: '#fb7185' }, // rosa
  { background: '#0f2a3d', foreground: '#7dd3fc' }, // celeste
  { background: '#0f3326', foreground: '#6ee7b7' }, // verde
  { background: '#2a1d4a', foreground: '#c4b5fd' }, // violeta
]

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = Array.from(words[0])[0]
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : ''
  return (first + last).toUpperCase()
}

export function avatarColor(name: string): AvatarColor {
  let hash = 0
  for (const char of name.trim().toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  }
  return PALETTE[hash % PALETTE.length]
}
