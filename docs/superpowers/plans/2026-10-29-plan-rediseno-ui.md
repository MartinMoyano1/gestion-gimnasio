# Rediseño de la interfaz — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar la interfaz shadcn casi por defecto por una interfaz oscura deportiva con identidad propia (naranja eléctrico, tipografía Archivo ancha), responsive para celular y compu, sin cambiar datos, reglas ni lógica.

**Architecture:** Se re-tematiza lo existente: tokens de color/tipografía/movimiento en un solo lugar (`src/index.css`), los seis componentes shadcn actuales se restilizan conservando su API, y se agregan piezas reutilizables (`Avatar`, `Skeleton`, `StatTile`, `EmptyState`, `PageHeader`, `Logo`) más una configuración de navegación por rol que alimenta una barra inferior (celular) y un menú lateral (compu). Cada pantalla se reescribe sobre esas piezas conservando su lógica y los textos/roles accesibles que usan los tests E2E.

**Tech Stack:** React 19, Vite 8, TypeScript 7, Tailwind 4 (tokens en `:root`, utilidades con `@utility`), shadcn/ui (preset radix-nova ya instalado), `@fontsource-variable/archivo` (nuevo, solo subconjunto latino), `lucide-react` (ya instalado), `radix-ui` (`DropdownMenu`, ya instalado), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-10-29-rediseno-ui-design.md` (diseño visual) — complementa a `docs/superpowers/specs/2026-10-29-gestion-gimnasio-design.md` (funcional).

## Global Constraints

- **No cambia ninguna lógica, dato ni regla de seguridad.** Solo presentación. `firestore.rules`, `src/lib/home.ts`, `src/features/*/**Api.ts`, `useGymMembers`, `SessionProvider`, `auth-context` no se tocan.
- **Solo modo oscuro.** No hay bloque `.dark` ni tema claro. `color-scheme: dark`.
- **Paleta (verbatim del spec, §3.1):** `--background #0b0d10`, `--foreground #f4f4f5`, `--card/--popover #14171c`, `--primary #ff5a1f`, `--primary-foreground #0b0d10`, `--secondary/--muted/--accent #1b1f26`, `--muted-foreground #9aa0ab`, `--border #22262d`, `--ring #ff5a1f`, `--destructive #f87171`, `--success #22c55e`, `--warning #f59e0b`, `--danger #ef4444`. **Excepción justificada:** `--input` es `#656d7b` (no `#2a2f38`) porque el spec exige contraste mínimo 3:1 para controles y `#2a2f38` solo da ≈1,4:1 contra el fondo.
- **Tipografía:** Archivo (variable, eje de ancho) para títulos (`font-stretch: 125%`, peso 800, mayúsculas, `letter-spacing: -0.01em`), números grandes y botones (`font-stretch: 112%`, peso 700, `letter-spacing: 0.04em`); Geist Variable para texto de lectura. **Solo subconjunto latino** de ambas fuentes; ninguna fuente se carga de internet.
- **Las mayúsculas se aplican con CSS (`text-transform: uppercase`)**; el texto real del DOM no cambia.
- `--radius: 0.875rem`. Tarjetas con borde fino de 1 px, sin sombras.
- **Zonas táctiles de 44 px o más** en celular (`h-11` mínimo en botones/enlaces principales); campos `text-base`.
- **Movimiento:** transiciones de 150–200 ms; entrada de pantalla con fundido + desplazamiento vertical de 8 px; todo se apaga con `prefers-reduced-motion: reduce`.
- **Español con voseo argentino** en todo el texto visible.
- **Selectores que usan los tests E2E y NO pueden cambiar** (Playwright `getByRole`/`getByLabel`/`getByText` son coincidencias por subcadena sin distinguir mayúsculas):
  - Ingreso: botones "Registrate" / "Ingresá" (alternar modo), "Ingresar", "Crear cuenta" (exacto), "Continuar con Google"; etiquetas "Nombre", "Email", "Contraseña". **Ningún otro elemento puede tener una etiqueta/`aria-label` que contenga "Nombre", "Email" o "Contraseña"** (no agregar, por ejemplo, un botón "Mostrar contraseña").
  - Elegir cómo empezar: enlaces cuyo nombre contenga "Crear mi gimnasio" y "Unirme a un gimnasio".
  - Formularios: etiquetas "Nombre del gimnasio", "Cuota mensual (ARS)", "Días de aviso antes del vencimiento", "Buscar gimnasio"; botones "Crear gimnasio", "Guardar cambios", "Pedir unirme", "Cancelar solicitud", "Reintentar".
  - Panel del dueño: **exactamente un `<h1>`** cuyo texto es el nombre del gimnasio, y **ningún otro encabezado** (`h1`–`h6`) con ese nombre (ni la barra lateral ni la cabecera usan encabezados).
  - Navegación: `<nav aria-label="Panel del dueño">` con enlaces cuyo nombre contiene "Panel", "Solicitudes" (más el contador), "Alumnos", "Ajustes". Puede haber dos `<nav>` con el mismo nombre en el DOM mientras uno esté oculto con `display: none` (Playwright ignora lo oculto).
  - Solicitudes: botones con `aria-label` "Aceptar a <nombre>" / "Rechazar a <nombre>"; el mensaje vacío exacto "No hay solicitudes pendientes." en un solo elemento; el nombre del alumno aparece en un solo elemento visible.
  - Estado: los textos "Esperando aprobación" y "Solicitud rechazada" aparecen en un único elemento cada uno; ninguna otra frase de esa pantalla los contiene.
  - Inicio del alumno: "Hola, <nombre>" en un único elemento.
- **Entorno (Windows):** usar la herramienta Bash. Java 21 no está en el PATH de la sesión y System32 debe ir **al final**. Antes de cualquier comando que levante emuladores (`npm run test:rules`, `npm run test:e2e`, `npm run capture:ui`) ejecutar en la misma llamada:
  `export PATH="/c/Program Files/Eclipse Adoptium/jdk-21.0.12.101-hotspot/bin:$PATH:/c/Windows/System32:/c/Windows/System32/WindowsPowerShell/v1.0"` y confirmar con `java -version`.
  Puertos de los emuladores: Firestore **8085**, Auth **9099**, Vite de E2E **5174** (el 8080 lo ocupa Docker del usuario; no tocarlo). Antes de correr E2E verificar que estén libres:
  `powershell -Command "Get-NetTCPConnection -LocalPort 8085,9099,5174 -State Listen -ErrorAction SilentlyContinue"`. `test:rules` y `test:e2e`/`capture:ui` no se pueden correr a la vez.
- **Iconos:** solo de `lucide-react` (v1.64). Nombres verificados: `House`, `Inbox`, `Users`, `SlidersHorizontal`, `Dumbbell`, `UserPlus`, `Search`, `Hourglass`, `CircleX`, `CirclePause`, `Plus`, `LogOut`, `WifiOff`, `Check`, `TriangleAlert`, `ChevronDown`, `LoaderCircle`, `CalendarClock`, `CircleCheck`.
- **Ramas:** trabajar en `ui-redesign` (crearla desde `main` antes de la Tarea 1). No mergear a `main` ni hacer push dentro de este plan.

## File Structure

```
index.html, vite.config.ts                      theme-color / manifest a #0b0d10
playwright.capture.config.ts                    config de capturas (reusa la base)
e2e/
  helpers.ts                                    clearEmulators, newPage, signUp, createGym, requestToJoin
  join-flow.spec.ts                             (usa helpers)
  touch-targets.spec.ts                         controles >= 44 px en celular
  capture-ui.ts                                 capturas de cada pantalla (celu y compu)
src/
  index.css                                     tokens, fuentes latinas, utilidades display-*, movimiento
  lib/
    contrast.ts (+ .test.ts)                    contraste WCAG
    theme-contrast.test.ts                      verifica los tokens reales de index.css
    avatar.ts (+ .test.ts)                      initials(), avatarColor()
  components/
    ui/{button,card,input,badge,alert,label}.tsx   restilizados (misma API)
    ui/skeleton.tsx                             nuevo
    ui/primitives.test.tsx
    Avatar.tsx (+ .test.tsx)
    Logo.tsx                                    LogoMark + Logo
    PageHeader.tsx, StatTile.tsx, EmptyState.tsx (+ blocks.test.tsx)
    NavList.tsx, BottomNav.tsx, Sidebar.tsx, UserMenu.tsx
    AppShell.tsx, OfflineBanner.tsx, FullScreenLoader.tsx   reescritos
  features/
    session/navigation.ts (+ .test.ts)          configuración de navegación por rol
    session/GymSwitcher.tsx, SessionErrorScreen.tsx         restilizados
    members/OwnerNav.tsx                        se elimina (reemplazado por navigation + NavList)
    auth/LoginPage.tsx
    gyms/{OnboardingPage,CreateGymPage,GymFormView,JoinGymPage,GymSettingsPage}.tsx
    members/{StatusPage,AdminHomePage,RequestsPage,MembersPage,MemberHomePage}.tsx
```

---

### Task 1: Tokens, fuentes latinas y contraste

**Files:**
- Modify: `src/index.css` (reescritura completa), `index.html:9`, `vite.config.ts` (manifest)
- Create: `src/lib/contrast.ts`, `src/lib/contrast.test.ts`, `src/lib/theme-contrast.test.ts`

**Interfaces:**
- Produces:
  - Utilidades CSS: `display-title`, `display-number`, `display-button`, `animate-page-enter`, `font-display`; colores Tailwind `success`, `warning`, `danger` (además de los de shadcn).
  - `hexToRgb(hex: string): [number, number, number]`, `luminance(hex: string): number`, `contrastRatio(a: string, b: string): number` en `@/lib/contrast`.

- [ ] **Step 0: Crear la rama**

Run: `git switch -c ui-redesign`
Expected: `Switched to a new branch 'ui-redesign'`.

- [ ] **Step 1: Instalar la fuente**

Run: `npm install @fontsource-variable/archivo`
Expected: termina sin errores.

- [ ] **Step 2: Escribir el test de contraste (helper) que falla**

`src/lib/contrast.test.ts`:
```ts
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
```

- [ ] **Step 3: Verificar que falla**

Run: `npx vitest run src/lib/contrast.test.ts`
Expected: FAIL — `Failed to resolve import "./contrast"`.

- [ ] **Step 4: Implementar `src/lib/contrast.ts`**

```ts
export function hexToRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) throw new Error(`Color hexadecimal inválido: ${hex}`)
  const value = parseInt(match[1], 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function channel(value: number): number {
  const s = value / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  const [high, low] = la >= lb ? [la, lb] : [lb, la]
  return (high + 0.05) / (low + 0.05)
}
```

- [ ] **Step 5: Verificar que pasa**

Run: `npx vitest run src/lib/contrast.test.ts`
Expected: `Tests  7 passed (7)`.

- [ ] **Step 6: Escribir el test del tema que falla**

`src/lib/theme-contrast.test.ts`:
```ts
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
```

- [ ] **Step 7: Verificar que falla**

Run: `npx vitest run src/lib/theme-contrast.test.ts`
Expected: FAIL (el `index.css` actual usa `oklch`, tiene bloque `.dark` y no tiene los tokens `success`/`warning`/`danger`).

- [ ] **Step 8: Reescribir `src/index.css`**

Reemplazá **todo** el contenido por:
```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

/* Tipografías: solo el subconjunto latino (cubre el español) para no engordar el bundle ni el caché de la PWA. */
@font-face {
  font-family: 'Geist Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url('../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2') format('woff2-variations');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}

@font-face {
  font-family: 'Archivo Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  font-stretch: 62% 125%;
  src: url('../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2') format('woff2-variations');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}

@theme inline {
  --font-sans: 'Geist Variable', sans-serif;
  --font-display: 'Archivo Variable', 'Geist Variable', sans-serif;
  --font-heading: var(--font-display);
  --color-sidebar-ring: var(--sidebar-ring);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar: var(--sidebar);
  --color-chart-5: var(--chart-5);
  --color-chart-4: var(--chart-4);
  --color-chart-3: var(--chart-3);
  --color-chart-2: var(--chart-2);
  --color-chart-1: var(--chart-1);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-danger: var(--danger);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --color-foreground: var(--foreground);
  --color-background: var(--background);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
  color-scheme: dark;
  --background: #0b0d10;
  --foreground: #f4f4f5;
  --card: #14171c;
  --card-foreground: #f4f4f5;
  --popover: #14171c;
  --popover-foreground: #f4f4f5;
  --primary: #ff5a1f;
  --primary-foreground: #0b0d10;
  --secondary: #1b1f26;
  --secondary-foreground: #f4f4f5;
  --muted: #1b1f26;
  --muted-foreground: #9aa0ab;
  --accent: #1b1f26;
  --accent-foreground: #f4f4f5;
  --destructive: #f87171;
  --success: #22c55e;
  --warning: #f59e0b;
  --danger: #ef4444;
  --border: #22262d;
  --input: #656d7b;
  --ring: #ff5a1f;
  --chart-1: #ff5a1f;
  --chart-2: #fbbf24;
  --chart-3: #22c55e;
  --chart-4: #7dd3fc;
  --chart-5: #c4b5fd;
  --radius: 0.875rem;
  --sidebar: #0f1216;
  --sidebar-foreground: #f4f4f5;
  --sidebar-primary: #ff5a1f;
  --sidebar-primary-foreground: #0b0d10;
  --sidebar-accent: #1b1f26;
  --sidebar-accent-foreground: #f4f4f5;
  --sidebar-border: #22262d;
  --sidebar-ring: #ff5a1f;
}

/* Tipografía de marca (mayúsculas por CSS: el texto del DOM no cambia). */
@utility display-title {
  font-family: 'Archivo Variable', 'Geist Variable', sans-serif;
  font-stretch: 125%;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.05;
  text-transform: uppercase;
}

@utility display-number {
  font-family: 'Archivo Variable', 'Geist Variable', sans-serif;
  font-stretch: 125%;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

@utility display-button {
  font-family: 'Archivo Variable', 'Geist Variable', sans-serif;
  font-stretch: 112%;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Entrada de pantalla: fundido + 8 px hacia arriba. */
@keyframes page-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@utility animate-page-enter {
  animation: page-enter 200ms ease-out both;
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  html {
    @apply bg-background font-sans;
  }
  body {
    @apply bg-background text-foreground antialiased;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- [ ] **Step 9: Actualizar `theme-color` y el manifest**

En `index.html` cambiá la línea 9:
```html
    <meta name="theme-color" content="#0b0d10" />
```
En `vite.config.ts`, dentro de `manifest`, cambiá `theme_color` y `background_color` de `'#0f172a'` a `'#0b0d10'` (los dos).

- [ ] **Step 10: Verificar tests y build**

Run: `npm test`
Expected: todos pasan: los 29 anteriores + 7 de `contrast.test.ts` + 20 de `theme-contrast.test.ts` (16 pares + 1 de definiciones + 1 de paleta + 1 de "sin `.dark`" + 1 de fuentes) = 56 en total. **Ninguno puede fallar.**
Run: `npm run build`
Expected: sin errores de TypeScript. Luego:
Run: `ls dist/assets | grep -iE "archivo|geist"`
Expected: exactamente **un** archivo `archivo-latin-wdth-normal-*.woff2` y **un** `geist-latin-wght-normal-*.woff2`; ninguno `latin-ext`, `cyrillic` ni `vietnamese`.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat(ui): tema oscuro deportivo, fuentes latinas y verificación de contraste"
```

---

### Task 2: Herramientas de verificación visual y de toque

**Files:**
- Create: `e2e/helpers.ts`, `e2e/touch-targets.spec.ts`, `e2e/capture-ui.ts`, `playwright.capture.config.ts`
- Modify: `e2e/join-flow.spec.ts`, `package.json` (script), `tsconfig.node.json` (include)

**Interfaces:**
- Produces:
  - `e2e/helpers.ts`: `clearEmulators(): Promise<void>`, `newPage(browser: Browser, baseURL: string, viewport?: { width: number; height: number }): Promise<Page>`, `signUp(page, name, email): Promise<void>`, `createGym(owner: Page): Promise<void>` (gimnasio "Gym Test"), `requestToJoin(student: Page, term?: string): Promise<void>` (por defecto busca `'gym'`).
  - `npm run capture:ui`: guarda PNG en `.superpowers/ui-shots/celu/` y `.superpowers/ui-shots/compu/` (ignorado por git).

- [ ] **Step 1: Crear `e2e/helpers.ts`**

```ts
import { expect, type Browser, type Page } from '@playwright/test'

export async function clearEmulators() {
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-gimnasio/databases/(default)/documents', {
    method: 'DELETE',
  })
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-gimnasio/accounts', { method: 'DELETE' })
}

export async function newPage(
  browser: Browser,
  baseURL: string,
  viewport?: { width: number; height: number },
): Promise<Page> {
  const context = await browser.newContext({ baseURL, viewport })
  return context.newPage()
}

export async function signUp(page: Page, name: string, email: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrate' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('secret123')
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click()
}

export async function createGym(owner: Page) {
  await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
  await owner.getByLabel('Nombre del gimnasio').fill('Gym Test')
  await owner.getByLabel('Cuota mensual').fill('20000')
  await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
  await expect(owner.getByRole('heading', { name: 'Gym Test' })).toBeVisible()
}

export async function requestToJoin(student: Page, term = 'gym') {
  await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
  await student.getByLabel('Buscar gimnasio').fill(term)
  await student.getByRole('button', { name: 'Pedir unirme' }).click()
  await expect(student.getByText('Esperando aprobación')).toBeVisible()
}
```

- [ ] **Step 2: Reescribir `e2e/join-flow.spec.ts` para usar los helpers**

```ts
import { expect, test } from '@playwright/test'
import { clearEmulators, createGym, newPage, requestToJoin, signUp } from './helpers'

test.beforeEach(async () => {
  await clearEmulators()
})

test('el alumno pide unirse, el dueño lo acepta y el alumno entra', async ({ browser, baseURL }) => {
  const owner = await newPage(browser, baseURL!)
  const student = await newPage(browser, baseURL!)

  await signUp(owner, 'Dueño Uno', 'dueno@test.com')
  await createGym(owner)

  await signUp(student, 'Alumna Uno', 'alumna@test.com')
  await requestToJoin(student)

  await owner.getByRole('navigation', { name: 'Panel del dueño' }).getByRole('link', { name: /Solicitudes/ }).click()
  await expect(owner.getByText('Alumna Uno')).toBeVisible()
  await owner.getByRole('button', { name: 'Aceptar' }).click()
  await expect(owner.getByText('No hay solicitudes pendientes.')).toBeVisible()

  await expect(student.getByText('Hola, Alumna Uno')).toBeVisible()
})

test('el dueño rechaza la solicitud y el alumno ve el rechazo', async ({ browser, baseURL }) => {
  const owner = await newPage(browser, baseURL!)
  const student = await newPage(browser, baseURL!)

  await signUp(owner, 'Dueño Dos', 'dueno2@test.com')
  await createGym(owner)

  await signUp(student, 'Alumno Dos', 'alumno2@test.com')
  await requestToJoin(student)

  await owner.getByRole('navigation', { name: 'Panel del dueño' }).getByRole('link', { name: /Solicitudes/ }).click()
  await owner.getByRole('button', { name: 'Rechazar' }).click()

  await expect(student.getByText('Solicitud rechazada')).toBeVisible()
})
```

- [ ] **Step 3: Crear `e2e/touch-targets.spec.ts`**

```ts
import { expect, test, type Locator } from '@playwright/test'
import { clearEmulators, createGym, newPage, signUp } from './helpers'

const MOBILE = { width: 390, height: 844 }

async function expectTouchTarget(locator: Locator, label: string) {
  await expect(locator, `${label}: visible`).toBeVisible()
  const box = await locator.boundingBox()
  expect(box, `${label}: sin caja`).not.toBeNull()
  expect(box!.height, `${label}: alto en px`).toBeGreaterThanOrEqual(44)
}

test.beforeEach(async () => {
  await clearEmulators()
})

test('los controles principales miden 44 px o más de alto en el celular', async ({ browser, baseURL }) => {
  const page = await newPage(browser, baseURL!, MOBILE)

  await page.goto('/')
  await expectTouchTarget(page.getByRole('button', { name: 'Continuar con Google' }), 'Continuar con Google')
  await expectTouchTarget(page.getByRole('button', { name: 'Ingresar', exact: true }), 'Ingresar')
  await expectTouchTarget(page.getByRole('button', { name: 'Registrate' }), 'Registrate')

  await signUp(page, 'Dueño Táctil', 'tactil@test.com')
  await expectTouchTarget(page.getByRole('link', { name: 'Crear mi gimnasio' }), 'Crear mi gimnasio')
  await expectTouchTarget(page.getByRole('link', { name: 'Unirme a un gimnasio' }), 'Unirme a un gimnasio')

  await createGym(page)
  const nav = page.getByRole('navigation', { name: 'Panel del dueño' })
  for (const label of ['Panel', 'Solicitudes', 'Alumnos', 'Ajustes']) {
    await expectTouchTarget(nav.getByRole('link', { name: label }), `Navegación: ${label}`)
  }
})
```

- [ ] **Step 4: Crear la config y el script de capturas**

`playwright.capture.config.ts`:
```ts
import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Misma config que los E2E, pero solo corre las capturas (archivo `capture-ui.ts`, que no coincide con *.spec.ts).
export default defineConfig({
  ...base,
  testMatch: /capture-ui\.ts$/,
  timeout: 120_000,
})
```

En `package.json`, dentro de `"scripts"`, agregá:
```json
    "capture:ui": "playwright test -c playwright.capture.config.ts",
```
En `tsconfig.node.json`, dentro de `"include"`, agregá `"playwright.capture.config.ts"` (junto a `"playwright.config.ts"`).

- [ ] **Step 5: Crear `e2e/capture-ui.ts`**

```ts
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { clearEmulators, newPage, signUp } from './helpers'

const SIZES = [
  { name: 'celu', width: 390, height: 844 },
  { name: 'compu', width: 1280, height: 800 },
] as const

const OUT = path.resolve('.superpowers', 'ui-shots')

for (const size of SIZES) {
  test(`capturas de la interfaz (${size.name})`, async ({ browser, baseURL }) => {
    await clearEmulators()
    const dir = path.join(OUT, size.name)
    mkdirSync(dir, { recursive: true })
    const viewport = { width: size.width, height: size.height }

    async function shot(page: Page, name: string) {
      await page.waitForTimeout(500) // deja terminar las animaciones de entrada
      await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true })
    }

    const owner = await newPage(browser, baseURL!, viewport)
    const student = await newPage(browser, baseURL!, viewport)

    await owner.goto('/')
    await shot(owner, '01-login')
    await owner.getByRole('button', { name: 'Registrate' }).click()
    await shot(owner, '02-registro')

    await signUp(owner, 'Martín Dueño', `dueno-${size.name}@test.com`)
    await expect(owner.getByRole('link', { name: 'Crear mi gimnasio' })).toBeVisible()
    await shot(owner, '03-empezar')

    await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
    await owner.getByLabel('Nombre del gimnasio').fill('Fuerza Total')
    await owner.getByLabel('Cuota mensual').fill('20000')
    await shot(owner, '04-crear-gimnasio')
    await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
    await expect(owner.getByRole('heading', { name: 'Fuerza Total' })).toBeVisible()
    await shot(owner, '05-panel-vacio')

    await signUp(student, 'Lucía Pérez', `alumna-${size.name}@test.com`)
    await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
    await expect(student.getByLabel('Buscar gimnasio')).toBeVisible()
    await shot(student, '06-buscar-gimnasio')
    await student.getByLabel('Buscar gimnasio').fill('fuerza')
    await expect(student.getByRole('button', { name: 'Pedir unirme' })).toBeVisible()
    await shot(student, '07-resultados')
    await student.getByRole('button', { name: 'Pedir unirme' }).click()
    await expect(student.getByText('Esperando aprobación')).toBeVisible()
    await shot(student, '08-esperando')

    const nav = owner.getByRole('navigation', { name: 'Panel del dueño' })
    await expect(nav.getByRole('link', { name: /Solicitudes/ })).toContainText('1')
    await shot(owner, '09-panel-con-solicitud')
    await nav.getByRole('link', { name: /Solicitudes/ }).click()
    await expect(owner.getByText('Lucía Pérez')).toBeVisible()
    await shot(owner, '10-solicitudes')
    await owner.getByRole('button', { name: 'Aceptar' }).click()
    await expect(owner.getByText('No hay solicitudes pendientes.')).toBeVisible()
    await shot(owner, '11-solicitudes-vacio')
    await nav.getByRole('link', { name: 'Alumnos' }).click()
    await expect(owner.getByText('Lucía Pérez')).toBeVisible()
    await shot(owner, '12-alumnos')
    await nav.getByRole('link', { name: 'Ajustes' }).click()
    await expect(owner.getByLabel('Nombre del gimnasio')).toBeVisible()
    await shot(owner, '13-ajustes')

    await expect(student.getByText('Hola, Lucía Pérez')).toBeVisible()
    await shot(student, '14-inicio-alumno')
  })
}
```

- [ ] **Step 6: Verificar (con el entorno de Windows de las Global Constraints)**

Run: `npm run build` → sin errores de TypeScript (cubre `tsconfig.node.json`).
Run: `npm run test:e2e`
Expected: `3 passed` (2 de `join-flow` + 1 de `touch-targets`).
Run: `npm run capture:ui`
Expected: `2 passed`; existen 14 PNG en `.superpowers/ui-shots/celu/` y 14 en `.superpowers/ui-shots/compu/`.
Run: `cp -r .superpowers/ui-shots .superpowers/ui-shots-antes` (queda la versión "antes" para comparar; está ignorada por git).
Abrí con la herramienta Read las capturas `.superpowers/ui-shots/celu/05-panel-vacio.png` y `.superpowers/ui-shots/compu/10-solicitudes.png` y confirmá que muestran la app (no una pantalla en blanco ni de error).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "test: helpers E2E compartidos, chequeo de zonas táctiles y capturas de pantalla"
```

---

### Task 3: Componentes base restilizados

**Files:**
- Modify: `src/components/ui/button.tsx`, `card.tsx`, `input.tsx`, `badge.tsx`, `alert.tsx`, `label.tsx` (reescritura; misma API pública)
- Create: `src/components/ui/skeleton.tsx`
- Test: `src/components/ui/primitives.test.tsx`

**Interfaces:**
- Consumes: utilidades `display-button`, colores `success`/`warning` de la Tarea 1.
- Produces (misma firma que antes, salvo lo nuevo):
  - `Button` (`variant`: `default | outline | secondary | ghost | destructive | link`; `size`: `default | xs | sm | lg | icon | icon-xs | icon-sm | icon-lg`; `asChild`) y `buttonVariants`. Tamaños: `default` `h-11`, `lg` `h-12`, `icon` `size-11`.
  - `Badge` (`variant`: `default` (naranja tenue) `| solid | secondary | success | warning | destructive | outline | ghost | link`) y `badgeVariants`.
  - `Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter`; `Alert, AlertTitle, AlertDescription, AlertAction`; `Input`; `Label`.
  - `Skeleton` (`<div data-slot="skeleton" aria-hidden="true">` con pulso).

- [ ] **Step 1: Escribir el test que falla**

`src/components/ui/primitives.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Alert, AlertDescription } from './alert'
import { Badge } from './badge'
import { Button } from './button'
import { Input } from './input'
import { Skeleton } from './skeleton'

describe('componentes base', () => {
  test('el botón por defecto mide 44 px y usa la tipografía de marca', () => {
    render(<Button>Aceptar</Button>)
    const button = screen.getByRole('button', { name: 'Aceptar' })
    expect(button).toHaveClass('h-11', 'display-button', 'bg-primary')
  })

  test('el botón grande mide 48 px y el de ícono 44 px', () => {
    render(
      <>
        <Button size="lg">Grande</Button>
        <Button size="icon" aria-label="Ícono">
          +
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Grande' })).toHaveClass('h-12')
    expect(screen.getByRole('button', { name: 'Ícono' })).toHaveClass('size-11')
  })

  test('la variante link no usa la tipografía de botón', () => {
    render(<Button variant="link">Más info</Button>)
    expect(screen.getByRole('button', { name: 'Más info' })).not.toHaveClass('display-button')
  })

  test('el badge success usa el color de éxito y el solid el primario', () => {
    render(
      <>
        <Badge variant="success">Activo</Badge>
        <Badge variant="solid">3</Badge>
      </>,
    )
    expect(screen.getByText('Activo')).toHaveClass('text-success')
    expect(screen.getByText('3')).toHaveClass('bg-primary')
  })

  test('el campo mide 48 px y usa texto de 16 px (sin zoom en iOS)', () => {
    render(<Input aria-label="Campo" />)
    expect(screen.getByLabelText('Campo')).toHaveClass('h-12', 'text-base')
  })

  test('el esqueleto está oculto para lectores de pantalla', () => {
    const { container } = render(<Skeleton className="h-4" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstElementChild).toHaveAttribute('data-slot', 'skeleton')
  })

  test('la alerta destructiva tiene rol alert y color de error', () => {
    render(
      <Alert variant="destructive">
        <AlertDescription>No pudimos guardar.</AlertDescription>
      </Alert>,
    )
    expect(screen.getByRole('alert')).toHaveClass('text-destructive')
  })
})
```

- [ ] **Step 2: Verificar que falla**

Run: `npx vitest run src/components/ui/primitives.test.tsx`
Expected: FAIL — `Failed to resolve import "./skeleton"` (y las demás aserciones fallarían con las clases actuales).

- [ ] **Step 3: Reescribir `button.tsx`**

```tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-transparent whitespace-nowrap transition-[color,background-color,border-color,transform,opacity] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "display-button bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "display-button border-input bg-transparent text-foreground hover:bg-secondary",
        secondary: "display-button bg-secondary text-secondary-foreground hover:bg-secondary/70",
        ghost: "display-button text-muted-foreground hover:bg-secondary hover:text-foreground",
        destructive:
          "display-button bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:ring-destructive/30",
        link: "text-sm font-medium text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-[0.8rem]",
        xs: "h-6 gap-1 rounded-lg px-2 text-[0.65rem]",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-12 px-6 text-sm",
        icon: "size-11",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 rounded-lg",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
```

- [ ] **Step 4: Reescribir `card.tsx`**

```tsx
import * as React from "react"
import { cn } from "cn"

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-2xl border border-border bg-card py-(--card-spacing) text-sm text-card-foreground [--card-spacing:--spacing(5)] has-data-[slot=card-footer]:pb-0 data-[size=sm]:[--card-spacing:--spacing(4)] data-[size=sm]:has-data-[slot=card-footer]:pb-0",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-2xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-display text-lg leading-snug font-bold group-data-[size=sm]/card:text-base",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-2xl border-t border-border bg-secondary/40 p-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
```

- [ ] **Step 5: Reescribir `input.tsx`**

```tsx
import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border border-input bg-card/60 px-4 text-base text-foreground transition-colors duration-150 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }
```

- [ ] **Step 6: Reescribir `badge.tsx`**

```tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 text-[11px] font-bold tracking-wider whitespace-nowrap uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-primary",
        solid: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-muted-foreground",
        success: "bg-success/15 text-success",
        warning: "bg-warning/15 text-warning",
        destructive: "bg-destructive/15 text-destructive",
        outline: "border-border text-foreground",
        ghost: "text-muted-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
```

- [ ] **Step 7: Reescribir `alert.tsx`**

```tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-xl border px-4 py-3 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "border-border bg-card text-card-foreground",
        destructive:
          "border-destructive/30 bg-destructive/10 text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-semibold group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2 right-2", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
```

- [ ] **Step 8: Ajustar `label.tsx` y crear `skeleton.tsx`**

En `src/components/ui/label.tsx` reemplazá la cadena de clases del `cn(...)` por:
```tsx
        "flex items-center gap-2 text-sm leading-none font-medium text-foreground/90 select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
```
`src/components/ui/skeleton.tsx`:
```tsx
import * as React from "react"
import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-secondary", className)}
      {...props}
    />
  )
}

export { Skeleton }
```

- [ ] **Step 9: Verificar**

Run: `npx vitest run src/components/ui/primitives.test.tsx`
Expected: `Tests  7 passed (7)`.
Run: `npm test` → todo en verde. Run: `npm run build` → sin errores.
Run (entorno de Windows): `npm run test:e2e` → `3 passed`.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat(ui): restiliza los componentes base y agrega Skeleton"
```

---

### Task 4: Avatar con iniciales (TDD)

**Files:**
- Create: `src/lib/avatar.ts`, `src/components/Avatar.tsx`
- Test: `src/lib/avatar.test.ts`, `src/components/Avatar.test.tsx`

**Interfaces:**
- Consumes: `contrastRatio` de `@/lib/contrast` (solo en el test).
- Produces:
  - `initials(name: string): string` — iniciales de la primera y la última palabra (máx. 2 letras, en mayúscula); `'?'` si el nombre está vacío.
  - `interface AvatarColor { background: string; foreground: string }`, `avatarColor(name: string): AvatarColor` — siempre el mismo color para el mismo nombre.
  - `<Avatar name: string; size?: 'sm' | 'md' | 'lg'; className?: string />` (decorativo, `aria-hidden`).

- [ ] **Step 1: Escribir los tests que fallan**

`src/lib/avatar.test.ts`:
```ts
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
```

`src/components/Avatar.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  test('muestra las iniciales y es decorativo', () => {
    render(<Avatar name="Lucía Pérez" />)
    const avatar = screen.getByText('LP')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
  })

  test('aplica el color del nombre', () => {
    render(<Avatar name="Lucía Pérez" />)
    const avatar = screen.getByText('LP')
    expect(avatar.style.color).not.toBe('')
    expect(avatar.style.backgroundColor).not.toBe('')
  })

  test('el tamaño lg es más grande que el md', () => {
    render(
      <>
        <Avatar name="Ana Gómez" size="md" />
        <Avatar name="Beto Ruiz" size="lg" />
      </>,
    )
    expect(screen.getByText('AG')).toHaveClass('size-10')
    expect(screen.getByText('BR')).toHaveClass('size-14')
  })
})
```

- [ ] **Step 2: Verificar que fallan**

Run: `npx vitest run src/lib/avatar.test.ts src/components/Avatar.test.tsx`
Expected: FAIL — `Failed to resolve import "./avatar"` / `"./Avatar"`.

- [ ] **Step 3: Implementar `src/lib/avatar.ts`**

```ts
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
```

- [ ] **Step 4: Implementar `src/components/Avatar.tsx`**

```tsx
import { avatarColor, initials } from '@/lib/avatar'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'size-8 text-[11px]',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
} as const

interface AvatarProps {
  name: string
  size?: keyof typeof SIZES
  className?: string
}

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  const color = avatarColor(name)
  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', SIZES[size], className)}
      style={{ backgroundColor: color.background, color: color.foreground }}
    >
      {initials(name)}
    </span>
  )
}
```

- [ ] **Step 5: Verificar que pasan**

Run: `npx vitest run src/lib/avatar.test.ts src/components/Avatar.test.tsx`
Expected: `Tests  12 passed (12)` (9 de `avatar.test.ts` + 3 de `Avatar.test.tsx`).
Run: `npm test && npm run build` → todo en verde.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ui): Avatar con iniciales y color determinístico"
```

---

### Task 5: Piezas de pantalla (Logo, PageHeader, StatTile, EmptyState)

**Files:**
- Create: `src/components/Logo.tsx`, `src/components/PageHeader.tsx`, `src/components/StatTile.tsx`, `src/components/EmptyState.tsx`
- Test: `src/components/blocks.test.tsx`

**Interfaces:**
- Consumes: `Skeleton` (Tarea 3), `cn` de `@/lib/utils`.
- Produces:
  - `LogoMark({ className }: { className?: string })` (barra con discos, decorativo, `currentColor`) y `Logo({ className }: { className?: string })` (marca + texto "Gestión Gimnasio" en un `<span>`, **no** un encabezado).
  - `PageHeader({ title: string; eyebrow?: string; description?: string; action?: ReactNode })` — el título es el único `<h1>` de la pantalla.
  - `StatTile({ value: number | string | null; label: string; icon: LucideIcon; to?: string; className?: string })` — `value === null` muestra un esqueleto; con `to` es un `<Link>`.
  - `EmptyState({ icon: LucideIcon; message: ReactNode; action?: ReactNode; className?: string })`.

- [ ] **Step 1: Escribir el test que falla**

`src/components/blocks.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { Inbox } from 'lucide-react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { EmptyState } from './EmptyState'
import { Logo, LogoMark } from './Logo'
import { PageHeader } from './PageHeader'
import { StatTile } from './StatTile'

describe('PageHeader', () => {
  test('el título es el único h1 y el sobretítulo es texto común', () => {
    render(<PageHeader eyebrow="Hola, Martín" title="Fuerza Total" description="Resumen del día" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Fuerza Total' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(screen.getByText('Hola, Martín')).toBeInTheDocument()
    expect(screen.getByText('Resumen del día')).toBeInTheDocument()
  })

  test('muestra la acción opcional', () => {
    render(<PageHeader title="Alumnos" action={<button>Nuevo</button>} />)
    expect(screen.getByRole('button', { name: 'Nuevo' })).toBeInTheDocument()
  })
})

describe('StatTile', () => {
  test('con "to" es un enlace con el valor y la etiqueta', () => {
    render(
      <MemoryRouter>
        <StatTile to="/admin/solicitudes" icon={Inbox} value={3} label="Solicitudes pendientes" />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: /Solicitudes pendientes/ })
    expect(link).toHaveAttribute('href', '/admin/solicitudes')
    expect(link).toHaveTextContent('3')
  })

  test('sin "to" no es un enlace', () => {
    render(<StatTile icon={Inbox} value={42} label="Alumnos activos" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  test('con value null muestra un esqueleto y no un número', () => {
    const { container } = render(<StatTile icon={Inbox} value={null} label="Alumnos activos" />)
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })
})

describe('EmptyState', () => {
  test('muestra el mensaje y la acción', () => {
    render(<EmptyState icon={Inbox} message="No hay solicitudes pendientes." action={<button>Actualizar</button>} />)
    expect(screen.getByText('No hay solicitudes pendientes.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument()
  })
})

describe('Logo', () => {
  test('la marca es decorativa y el texto no es un encabezado', () => {
    const { container } = render(
      <>
        <LogoMark />
        <Logo />
      </>,
    )
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText(/Gestión/)).toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Verificar que falla**

Run: `npx vitest run src/components/blocks.test.tsx`
Expected: FAIL — `Failed to resolve import "./EmptyState"` (y los demás).

- [ ] **Step 3: Crear `src/components/Logo.tsx`**

```tsx
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="96 176 320 160" aria-hidden="true" fill="currentColor" className={className}>
      <rect x="96" y="216" width="40" height="80" rx="8" />
      <rect x="144" y="176" width="40" height="160" rx="8" />
      <rect x="184" y="240" width="144" height="32" />
      <rect x="328" y="176" width="40" height="160" rx="8" />
      <rect x="376" y="216" width="40" height="80" rx="8" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className="h-4 text-primary" />
      <span className="display-title text-sm">
        Gestión <span className="text-primary">Gimnasio</span>
      </span>
    </span>
  )
}
```

- [ ] **Step 4: Crear `PageHeader.tsx`, `StatTile.tsx` y `EmptyState.tsx`**

`src/components/PageHeader.tsx`:
```tsx
import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  eyebrow?: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ title, eyebrow, description, action }: PageHeaderProps) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold tracking-[0.14em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="display-title text-3xl break-words md:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
  )
}
```

`src/components/StatTile.tsx`:
```tsx
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface StatTileProps {
  value: number | string | null
  label: string
  icon: LucideIcon
  to?: string
  className?: string
}

export function StatTile({ value, label, icon: Icon, to, className }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-semibold tracking-wider uppercase">{label}</span>
        <Icon className="size-4 shrink-0" aria-hidden="true" />
      </div>
      <div className="mt-4">
        {value === null ? (
          <Skeleton className="h-10 w-16" />
        ) : (
          <span className="display-number text-5xl text-primary">{value}</span>
        )}
      </div>
    </>
  )
  const classes = cn(
    'block rounded-2xl border border-border bg-card p-5 transition-colors duration-150',
    to && 'hover:border-primary/60 hover:bg-secondary/40',
    className,
  )
  return to ? (
    <Link to={to} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}
```

`src/components/EmptyState.tsx`:
```tsx
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  message: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, message, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-12 text-center',
        className,
      )}
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <p className="max-w-xs text-sm text-muted-foreground">{message}</p>
      {action}
    </div>
  )
}
```

- [ ] **Step 5: Verificar que pasa**

Run: `npx vitest run src/components/blocks.test.tsx`
Expected: `Tests  7 passed (7)`.
Run: `npm test && npm run build` → todo en verde.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ui): Logo, PageHeader, StatTile y EmptyState"
```

---

### Task 6: Navegación y estructura responsive (TDD de la configuración)

**Files:**
- Create: `src/features/session/navigation.ts`, `src/components/NavList.tsx`, `src/components/BottomNav.tsx`, `src/components/Sidebar.tsx`, `src/components/UserMenu.tsx`
- Modify (reescritura): `src/components/AppShell.tsx`, `src/features/session/GymSwitcher.tsx`, `src/components/OfflineBanner.tsx`
- Delete: `src/features/members/OwnerNav.tsx`
- Test: `src/features/session/navigation.test.ts`

**Interfaces:**
- Consumes: `Logo` (T5), `Avatar` (T4), `useSession`, `useRequiredUser`, `profileFromUser`, `logOut`, `useGymMembers`, `HomeTarget`.
- Produces:
  - `interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: number }`, `interface NavConfig { label: string; items: NavItem[] }`, `navFor(kind: HomeTarget['kind'], counts: { pending: number }): NavConfig | null` — dueño: `label 'Panel del dueño'` con 4 entradas; alumno: `label 'Menú principal'` con 1 entrada; otros estados: `null`.
  - `GymSwitcher({ className }: { className?: string })`.

- [ ] **Step 1: Escribir el test que falla**

`src/features/session/navigation.test.ts`:
```ts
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
```

- [ ] **Step 2: Verificar que falla**

Run: `npx vitest run src/features/session/navigation.test.ts`
Expected: FAIL — `Failed to resolve import "./navigation"`.

- [ ] **Step 3: Implementar `src/features/session/navigation.ts`**

```ts
import { House, Inbox, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'
import type { HomeTarget } from '@/lib/home'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: number
}

export interface NavConfig {
  label: string
  items: NavItem[]
}

// Una sola fuente de verdad para la barra inferior (celular) y el menú lateral (compu).
// Los Planes 2 y 3 agregan entradas acá.
export function navFor(kind: HomeTarget['kind'], counts: { pending: number }): NavConfig | null {
  switch (kind) {
    case 'owner':
      return {
        label: 'Panel del dueño',
        items: [
          { to: '/admin', label: 'Panel', icon: House, end: true },
          { to: '/admin/solicitudes', label: 'Solicitudes', icon: Inbox, badge: counts.pending },
          { to: '/admin/alumnos', label: 'Alumnos', icon: Users },
          { to: '/admin/configuracion', label: 'Ajustes', icon: SlidersHorizontal },
        ],
      }
    case 'member':
      return {
        label: 'Menú principal',
        items: [{ to: '/alumno', label: 'Inicio', icon: House, end: true }],
      }
    default:
      return null
  }
}
```

- [ ] **Step 3b: Verificar que pasa**

Run: `npx vitest run src/features/session/navigation.test.ts`
Expected: `Tests  4 passed (4)`.

- [ ] **Step 4: Crear `NavList.tsx`, `BottomNav.tsx`, `UserMenu.tsx` y `Sidebar.tsx`**

`src/components/NavList.tsx`:
```tsx
import { NavLink } from 'react-router-dom'
import type { NavItem } from '@/features/session/navigation'
import { cn } from '@/lib/utils'

interface NavListProps {
  items: NavItem[]
  orientation: 'horizontal' | 'vertical'
}

export function NavList({ items, orientation }: NavListProps) {
  return (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'relative flex items-center font-semibold transition-colors duration-150',
              orientation === 'horizontal'
                ? 'h-16 flex-1 flex-col justify-center gap-1 text-[11px]'
                : 'h-11 gap-3 rounded-xl px-3 text-sm',
              isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              orientation === 'vertical' && isActive && 'bg-primary/10',
            )
          }
        >
          <span className="relative">
            <item.icon className="size-5" aria-hidden="true" />
            {item.badge ? (
              <span className="absolute -top-2 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {item.badge}
              </span>
            ) : null}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </>
  )
}
```

`src/components/BottomNav.tsx`:
```tsx
import type { NavConfig } from '@/features/session/navigation'
import { NavList } from './NavList'

export function BottomNav({ nav }: { nav: NavConfig }) {
  return (
    <nav
      aria-label={nav.label}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <NavList items={nav.items} orientation="horizontal" />
    </nav>
  )
}
```

`src/components/UserMenu.tsx`:
```tsx
import { LogOut } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { logOut } from '@/features/auth/authApi'
import { useRequiredUser } from '@/features/auth/auth-context'
import { profileFromUser } from '@/features/members/membersApi'
import { Avatar } from './Avatar'

export function UserMenu() {
  const profile = profileFromUser(useRequiredUser())

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Menú de usuario"
          className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Avatar name={profile.displayName} size="md" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{profile.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => void logOut()}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold outline-none data-[highlighted]:bg-secondary"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Salir
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
```

`src/components/Sidebar.tsx`:
```tsx
import { LogOut } from 'lucide-react'
import { logOut } from '@/features/auth/authApi'
import { useRequiredUser } from '@/features/auth/auth-context'
import { profileFromUser } from '@/features/members/membersApi'
import type { NavConfig } from '@/features/session/navigation'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { NavList } from './NavList'
import { Button } from './ui/button'

export function Sidebar({ nav }: { nav: NavConfig }) {
  const profile = profileFromUser(useRequiredUser())

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-6 border-r border-border bg-sidebar p-4 md:flex">
      <Logo />
      <GymSwitcher className="w-full" />
      <nav aria-label={nav.label} className="flex flex-col gap-1">
        <NavList items={nav.items} orientation="vertical" />
      </nav>
      <div className="mt-auto flex items-center gap-3 border-t border-border pt-4">
        <Avatar name={profile.displayName} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{profile.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Salir" onClick={() => void logOut()}>
          <LogOut aria-hidden="true" />
        </Button>
      </div>
    </aside>
  )
}
```

- [ ] **Step 5: Reescribir `GymSwitcher.tsx`, `OfflineBanner.tsx` y `AppShell.tsx`**

`src/features/session/GymSwitcher.tsx`:
```tsx
import { ChevronDown, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useSession } from './SessionProvider'

export function GymSwitcher({ className }: { className?: string }) {
  const { ownedGyms, memberships, gymsById, activeGymId, setActiveGymId } = useSession()
  const navigate = useNavigate()

  const options = [
    ...ownedGyms.map((gym) => ({ id: gym.id, label: `${gym.name} (dueño)` })),
    ...memberships
      .filter((m) => !ownedGyms.some((gym) => gym.id === m.gymId))
      .map((m) => ({
        id: m.gymId,
        label: `${gymsById[m.gymId]?.name ?? '…'}${m.status === 'pending' ? ' (pendiente)' : ''}`,
      })),
  ]

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      {options.length > 0 ? (
        <div className="relative min-w-0 flex-1">
          <select
            aria-label="Gimnasio activo"
            className="h-11 w-full min-w-0 appearance-none truncate rounded-full border border-input bg-card pr-10 pl-4 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            value={activeGymId ?? ''}
            onChange={(e) => {
              setActiveGymId(e.target.value)
              navigate('/')
            }}
          >
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      ) : (
        <Logo className="flex-1" />
      )}
      <Link
        to="/empezar"
        aria-label="Agregar otro gimnasio"
        className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'rounded-full')}
      >
        <Plus aria-hidden="true" />
      </Link>
    </div>
  )
}
```

`src/components/OfflineBanner.tsx`:
```tsx
import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (online) return null
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 border-b border-warning/30 bg-warning/15 px-3 py-2 text-center text-sm font-medium text-warning backdrop-blur"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden="true" />
      <span>Sin conexión: los cambios se guardarán cuando vuelva internet.</span>
    </div>
  )
}
```

`src/components/AppShell.tsx`:
```tsx
import { Outlet, useLocation } from 'react-router-dom'
import { useGymMembers } from '@/features/members/useGymMembers'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { navFor } from '@/features/session/navigation'
import { useSession } from '@/features/session/SessionProvider'
import { cn } from '@/lib/utils'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from './OfflineBanner'
import { Sidebar } from './Sidebar'
import { UserMenu } from './UserMenu'

export function AppShell() {
  const { home, activeGymId } = useSession()
  const location = useLocation()
  const { members } = useGymMembers(home.kind === 'owner' ? activeGymId : null)
  const pending = members.filter((m) => m.status === 'pending').length
  const nav = navFor(home.kind, { pending })

  return (
    <div className="min-h-dvh">
      <OfflineBanner />
      {nav && <Sidebar nav={nav} />}
      <div className={cn(nav && 'md:pl-60')}>
        <header
          className={cn(
            'sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur',
            nav && 'md:hidden',
          )}
        >
          <GymSwitcher className="flex-1" />
          <UserMenu />
        </header>
        <main className={cn('mx-auto w-full px-4 pt-6 pb-28 md:px-8 md:pb-10', nav ? 'max-w-[960px]' : 'max-w-xl')}>
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
      {nav && <BottomNav nav={nav} />}
    </div>
  )
}
```

- [ ] **Step 6: Eliminar `OwnerNav.tsx`**

Run: `git rm src/features/members/OwnerNav.tsx`
Run: `grep -rn "OwnerNav" src` → no debe haber coincidencias.

- [ ] **Step 7: Verificar**

Run: `npm test` → todo en verde (incluye el test existente de `OfflineBanner`).
Run: `npm run build` → sin errores de TypeScript.
Run (entorno de Windows): `npm run test:e2e` → `3 passed`. Si falla, **no relajes aserciones**: revisá primero las Global Constraints (selectores) y diagnosticá con el mensaje de Playwright.
Run: `npm run capture:ui`, luego abrí con Read `.superpowers/ui-shots/celu/05-panel-vacio.png` y `.superpowers/ui-shots/compu/05-panel-vacio.png`. Confirmá: en celular hay cabecera arriba y barra inferior de 4 íconos sin tapar el contenido; en compu hay menú lateral a la izquierda y **no** hay barra inferior ni cabecera duplicada.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(ui): navegación responsive con barra inferior, menú lateral y menú de usuario"
```

---

### Task 7: Pantalla de ingreso

**Files:**
- Modify (reescritura): `src/features/auth/LoginPage.tsx`

**Interfaces:**
- Consumes: `LogoMark` (T5), `Card`, `CardContent`, `Button`, `Input`, `Label`, `Alert`, `AlertDescription`; lógica de `authApi`, `auth-context`, `authErrors` (sin cambios).
- Produces: `<LoginPage />` con la misma lógica y los mismos textos accesibles que antes (ver Global Constraints).

- [ ] **Step 1: Reescribir `LoginPage.tsx`**

```tsx
import { LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { LogoMark } from '@/components/Logo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from './authApi'
import { useAuth } from './auth-context'
import { authErrorMessage } from './authErrors'

type Mode = 'login' | 'signup'

export function LoginPage() {
  const { user, loading } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  const isLogin = mode === 'login'

  async function run(action: () => Promise<void>) {
    setError(null)
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isLogin && name.trim().length < 2) {
      setError('Ingresá tu nombre.')
      return
    }
    void run(() => (isLogin ? signInWithEmail(email, password) : signUpWithEmail(name.trim(), email, password)))
  }

  return (
    <div className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px] bg-[radial-gradient(60%_80%_at_50%_0%,rgba(255,90,31,0.28),transparent_70%)]"
      />
      <div className="animate-page-enter w-full max-w-md">
        <div className="mb-8 text-center">
          <LogoMark className="mx-auto mb-6 h-12 text-primary" />
          <h1 className="display-title text-4xl sm:text-5xl">{isLogin ? 'Entrá a tu gimnasio' : 'Creá tu cuenta'}</h1>
          <p className="mt-3 text-sm text-muted-foreground">Cuotas, rutinas y seguimiento en un solo lugar.</p>
        </div>
        <Card>
          <CardContent className="grid gap-5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => void run(signInWithGoogle)}
            >
              Continuar con Google
            </Button>
            <div className="flex items-center gap-3 text-xs tracking-widest text-muted-foreground uppercase">
              <span className="h-px flex-1 bg-border" />o con tu correo
              <span className="h-px flex-1 bg-border" />
            </div>
            <form onSubmit={handleSubmit} className="grid gap-4">
              {!isLogin && (
                <div className="grid gap-2">
                  <Label htmlFor="name">Nombre</Label>
                  <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {isLogin ? 'Ingresar' : 'Crear cuenta'}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
              <button
                type="button"
                className="inline-flex min-h-11 items-center px-2 font-semibold text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setMode(isLogin ? 'signup' : 'login')
                  setError(null)
                }}
              >
                {isLogin ? 'Registrate' : 'Ingresá'}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```
(El separador dice "o con tu correo" a propósito: no debe contener "email".)

- [ ] **Step 2: Verificar**

Run: `npm test && npm run build` → verde.
Run (entorno de Windows): `npm run test:e2e` → `3 passed` (usa el ingreso en todos los tests, incluido el de 44 px).
Run: `npm run capture:ui`; abrí con Read `.superpowers/ui-shots/celu/01-login.png`, `.superpowers/ui-shots/celu/02-registro.png` y `.superpowers/ui-shots/compu/01-login.png`. Confirmá: resplandor naranja arriba, logo, título grande en mayúsculas sin cortarse en 390 px de ancho, tarjeta con botón de Google, separador, campos y botón naranja; sin desbordes horizontales.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat(ui): pantalla de ingreso con resplandor, título grande y tarjeta"
```

---

### Task 8: Elegir cómo empezar, formularios de gimnasio y búsqueda

**Files:**
- Modify (reescritura): `src/features/gyms/OnboardingPage.tsx`, `src/features/gyms/GymFormView.tsx`, `src/features/gyms/CreateGymPage.tsx`, `src/features/gyms/GymSettingsPage.tsx`, `src/features/gyms/JoinGymPage.tsx`

**Interfaces:**
- Consumes: `PageHeader`, `EmptyState`, `Skeleton`, `Card`, `Badge`, `Button`, `Input`, `Label`, `Alert`; `initials` de `@/lib/avatar`; toda la lógica existente (`parseGymForm`, `createGym`, `updateGym`, `listGyms`, `filterGyms`, `requestToJoin`, `profileFromUser`, `useSession`, `MEMBER_STATUS_LABEL`).
- Produces: las mismas exportaciones con las mismas props (`GymForm` de `GymFormView.tsx` sigue exportándose como `GymForm`).

- [ ] **Step 1: Reescribir `OnboardingPage.tsx`**

```tsx
import { Dumbbell, UserPlus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { cn } from '@/lib/utils'

interface ChoiceCardProps {
  to: string
  icon: LucideIcon
  kicker: string
  title: string
  text: string
  primary?: boolean
}

function ChoiceCard({ to, icon: Icon, kicker, title, text, primary }: ChoiceCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center gap-4 rounded-2xl border p-5 transition-colors duration-150 active:scale-[0.99]',
        primary
          ? 'border-primary/40 bg-primary/10 hover:bg-primary/15'
          : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/40',
      )}
    >
      <span
        className={cn(
          'flex size-14 shrink-0 items-center justify-center rounded-2xl',
          primary ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary',
        )}
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">{kicker}</span>
        <span className="font-display block text-xl font-bold">{title}</span>
        <span className="mt-1 block text-sm text-muted-foreground">{text}</span>
      </span>
    </Link>
  )
}

export function OnboardingPage() {
  return (
    <div>
      <PageHeader eyebrow="Bienvenido" title="¿Cómo querés usar la app?" description="Elegí una opción para empezar." />
      <div className="grid gap-4">
        <ChoiceCard
          primary
          to="/crear-gimnasio"
          icon={Dumbbell}
          kicker="Soy dueño o entrenador"
          title="Crear mi gimnasio"
          text="Configurá tu gimnasio y la cuota, y recibí a tus alumnos."
        />
        <ChoiceCard
          to="/unirme"
          icon={UserPlus}
          kicker="Soy alumno"
          title="Unirme a un gimnasio"
          text="Buscá el tuyo y pedí unirte: el dueño tiene que aceptarte."
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Reescribir `GymFormView.tsx`**

```tsx
import { LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseGymForm, type GymFormErrors, type GymFormInput, type GymFormValue } from './gymForm'

interface GymFormProps {
  initial: GymFormInput
  submitLabel: string
  onSubmit: (value: GymFormValue) => Promise<void>
}

export function GymForm({ initial, submitLabel, onSubmit }: GymFormProps) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<GymFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const set = (field: keyof GymFormInput) => (e: { target: { value: string } }) =>
    setValues((prev) => ({ ...prev, [field]: e.target.value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = parseGymForm(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setFormError(null)
    setBusy(true)
    try {
      await onSubmit(result.value)
    } catch (error) {
      console.error(error)
      setFormError('No pudimos guardar los cambios. Intentá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="gym-name">Nombre del gimnasio</Label>
        <Input id="gym-name" value={values.name} onChange={set('name')} aria-invalid={!!errors.name} />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="gym-fee">Cuota mensual (ARS)</Label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-muted-foreground"
          >
            $
          </span>
          <Input
            id="gym-fee"
            className="pl-9"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={values.monthlyFee}
            onChange={set('monthlyFee')}
            aria-invalid={!!errors.monthlyFee}
          />
        </div>
        {errors.monthlyFee && <p className="text-sm text-destructive">{errors.monthlyFee}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="gym-reminder">Días de aviso antes del vencimiento</Label>
        <Input
          id="gym-reminder"
          type="number"
          inputMode="numeric"
          min={0}
          max={30}
          value={values.reminderDays}
          onChange={set('reminderDays')}
          aria-invalid={!!errors.reminderDays}
        />
        {errors.reminderDays && <p className="text-sm text-destructive">{errors.reminderDays}</p>}
      </div>
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" size="lg" disabled={busy} className="w-full md:w-auto md:self-start">
        {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {submitLabel}
      </Button>
    </form>
  )
}
```

- [ ] **Step 3: Reescribir `CreateGymPage.tsx` y `GymSettingsPage.tsx`**

`src/features/gyms/CreateGymPage.tsx`:
```tsx
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { createGym } from './gymsApi'

export function CreateGymPage() {
  const user = useRequiredUser()
  const { setActiveGymId } = useSession()
  const navigate = useNavigate()

  return (
    <div>
      <PageHeader eyebrow="Nuevo gimnasio" title="Creá tu gimnasio" description="Podés cambiar estos datos cuando quieras." />
      <Card>
        <CardContent>
          <GymForm
            initial={{ name: '', monthlyFee: '', reminderDays: '7' }}
            submitLabel="Crear gimnasio"
            onSubmit={async (value) => {
              const gymId = await createGym(user.uid, value)
              setActiveGymId(gymId)
              navigate('/')
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
```

`src/features/gyms/GymSettingsPage.tsx`:
```tsx
import { Check } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { updateGym } from './gymsApi'

export function GymSettingsPage() {
  const { activeGym } = useSession()
  const [saved, setSaved] = useState(false)

  if (!activeGym) return null
  return (
    <div>
      <PageHeader eyebrow={activeGym.name} title="Ajustes del gimnasio" />
      <div className="grid gap-4">
        {saved && (
          <Alert className="border-success/30 bg-success/10 text-success">
            <Check aria-hidden="true" />
            <AlertDescription className="text-success">Cambios guardados.</AlertDescription>
          </Alert>
        )}
        <Card>
          <CardContent>
            <GymForm
              key={activeGym.id}
              initial={{
                name: activeGym.name,
                monthlyFee: String(activeGym.monthlyFee),
                reminderDays: String(activeGym.reminderDays),
              }}
              submitLabel="Guardar cambios"
              onSubmit={async (value) => {
                setSaved(false)
                await updateGym(activeGym.id, value)
                setSaved(true)
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```
(El eyebrow de Ajustes muestra el nombre del gimnasio como texto común, **no** como encabezado.)

- [ ] **Step 4: Reescribir `JoinGymPage.tsx`**

```tsx
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useRequiredUser } from '@/features/auth/auth-context'
import { MEMBER_STATUS_LABEL } from '@/features/members/statusLabels'
import { profileFromUser, requestToJoin } from '@/features/members/membersApi'
import { useSession } from '@/features/session/SessionProvider'
import { initials } from '@/lib/avatar'
import type { Gym } from '@/lib/types'
import { filterGyms } from './gymSearch'
import { listGyms } from './gymsApi'

export function JoinGymPage() {
  const user = useRequiredUser()
  const { memberships, setActiveGymId } = useSession()
  const navigate = useNavigate()
  const [gyms, setGyms] = useState<Gym[] | null>(null)
  const [term, setTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    listGyms()
      .then(setGyms)
      .catch((e) => {
        console.error(e)
        setError('No pudimos cargar los gimnasios. Revisá tu conexión.')
        setGyms([])
      })
  }, [])

  const visible = useMemo(
    () => filterGyms(gyms ?? [], term).filter((gym) => gym.ownerUid !== user.uid),
    [gyms, term, user.uid],
  )

  async function join(gym: Gym) {
    setBusyId(gym.id)
    setError(null)
    try {
      await requestToJoin(gym.id, profileFromUser(user))
      setActiveGymId(gym.id)
      navigate('/estado')
    } catch (e) {
      console.error(e)
      setError('No pudimos enviar la solicitud. Intentá de nuevo.')
      setBusyId(null)
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Alumnos" title="Unirme a un gimnasio" description="Buscá el tuyo y pedí unirte." />
      <div className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="search">Buscar gimnasio</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="search"
              className="pl-11"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Nombre del gimnasio"
            />
          </div>
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {gyms === null && (
          <div className="grid gap-3" aria-busy="true">
            <span className="sr-only">Cargando gimnasios…</span>
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        )}
        {gyms !== null && visible.length === 0 && <EmptyState icon={Search} message="No encontramos gimnasios." />}
        <ul className="grid gap-3">
          {visible.map((gym) => {
            const existing = memberships.find((m) => m.gymId === gym.id)
            return (
              <li key={gym.id}>
                <Card>
                  <CardContent className="flex items-center gap-4">
                    <span
                      aria-hidden="true"
                      className="display-number flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg text-primary-foreground"
                    >
                      {initials(gym.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{gym.name}</span>
                    {existing ? (
                      <Badge variant="secondary">{MEMBER_STATUS_LABEL[existing.status]}</Badge>
                    ) : (
                      <Button disabled={busyId !== null} onClick={() => void join(gym)}>
                        Pedir unirme
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verificar**

Run: `npm test && npm run build` → verde.
Run (entorno de Windows): `npm run test:e2e` → `3 passed`.
Run: `npm run capture:ui`; abrí con Read `celu/03-empezar.png`, `celu/04-crear-gimnasio.png`, `celu/06-buscar-gimnasio.png`, `celu/07-resultados.png`, `celu/13-ajustes.png` y `compu/04-crear-gimnasio.png`. Confirmá: tarjetas de elección con ícono, formulario dentro de tarjeta con `$` dentro de la cuota, buscador con lupa, resultados con cuadrado naranja de iniciales, textos sin cortarse.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ui): elegir cómo empezar, formularios y búsqueda de gimnasios"
```

---

### Task 9: Estado de la solicitud, carga y error de sesión

**Files:**
- Modify (reescritura): `src/features/members/StatusPage.tsx`, `src/components/FullScreenLoader.tsx`, `src/features/session/SessionErrorScreen.tsx`

**Interfaces:**
- Consumes: `LogoMark` (T5), `Alert`, `Button`; lógica existente de `StatusPage` (`cancelRequest`, `useSession`, `useRequiredUser`).
- Produces: las mismas exportaciones; `SessionErrorScreen` conserva el `role="alert"` con "No pudimos cargar tus datos" y el botón "Reintentar" (su test existente debe seguir pasando).

- [ ] **Step 1: Reescribir `StatusPage.tsx`**

```tsx
import { CircleX, CirclePause, Hourglass, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { cn } from '@/lib/utils'
import { cancelRequest } from './membersApi'

interface Tone {
  icon: LucideIcon
  iconClass: string
  haloClass: string
}

const TONES: Record<'pending' | 'rejected' | 'inactive', Tone> = {
  pending: { icon: Hourglass, iconClass: 'text-primary', haloClass: 'bg-primary' },
  rejected: { icon: CircleX, iconClass: 'text-destructive', haloClass: 'bg-destructive' },
  inactive: { icon: CirclePause, iconClass: 'text-warning', haloClass: 'bg-warning' },
}

export function StatusPage() {
  const user = useRequiredUser()
  const { home, gymsById } = useSession()
  const [error, setError] = useState<string | null>(null)

  if (home.kind !== 'pending' && home.kind !== 'blocked') return <Navigate to="/" replace />

  const gymId = home.gymId
  const gymName = gymsById[gymId]?.name ?? 'el gimnasio'

  async function cancel() {
    setError(null)
    try {
      await cancelRequest(gymId, user.uid)
    } catch (e) {
      console.error(e)
      setError('No pudimos cancelar la solicitud. Intentá de nuevo.')
    }
  }

  let tone = TONES.pending
  let title = 'Esperando aprobación'
  let description = `Tu solicitud para unirte a ${gymName} está pendiente. Cuando el dueño la acepte vas a poder entrar.`
  if (home.kind === 'blocked' && home.status === 'rejected') {
    tone = TONES.rejected
    title = 'Solicitud rechazada'
    description = `${gymName} no aceptó tu solicitud.`
  } else if (home.kind === 'blocked') {
    tone = TONES.inactive
    title = 'Membresía inactiva'
    description = `Tu membresía en ${gymName} está inactiva. Hablá con el gimnasio para reactivarla.`
  }
  const Icon = tone.icon

  return (
    <div className="flex flex-col items-center gap-6 py-10 text-center">
      <div className="relative flex size-28 items-center justify-center rounded-full border border-border bg-card">
        <span aria-hidden="true" className={cn('absolute inset-2 rounded-full opacity-30 blur-2xl', tone.haloClass)} />
        <Icon className={cn('relative size-12', tone.iconClass)} aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="display-title text-3xl">{title}</h1>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
      {error && (
        <Alert variant="destructive" className="max-w-sm">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {home.kind === 'pending' && (
        <Button variant="outline" size="lg" onClick={() => void cancel()}>
          Cancelar solicitud
        </Button>
      )}
    </div>
  )
}
```
(Importante: la descripción de "pendiente" no contiene "Esperando aprobación" y la de "rechazada" no contiene "Solicitud rechazada"; los tests E2E buscan esos textos como únicos.)

- [ ] **Step 2: Reescribir `FullScreenLoader.tsx` y `SessionErrorScreen.tsx`**

`src/components/FullScreenLoader.tsx`:
```tsx
import { LogoMark } from './Logo'

export function FullScreenLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <LogoMark className="h-10 animate-pulse text-primary" />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}
```

`src/features/session/SessionErrorScreen.tsx`:
```tsx
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function SessionErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-6 text-center">
        <div className="flex size-20 items-center justify-center rounded-full border border-border bg-card text-warning">
          <TriangleAlert className="size-9" aria-hidden="true" />
        </div>
        <div role="alert" className="space-y-2">
          <p className="display-title text-2xl">No pudimos cargar tus datos</p>
          <p className="text-sm text-muted-foreground">Revisá tu conexión e intentá de nuevo.</p>
        </div>
        <Button size="lg" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verificar**

Run: `npm test` → verde (incluye `SessionErrorScreen.test.tsx` sin cambios).
Run: `npm run build` → verde.
Run (entorno de Windows): `npm run test:e2e` → `3 passed` (cubre "Esperando aprobación" y "Solicitud rechazada").
Run: `npm run capture:ui`; abrí con Read `celu/08-esperando.png` y `compu/08-esperando.png`. Confirmá: ícono grande con halo naranja, título en mayúsculas, descripción y botón "Cancelar solicitud"; centrado y sin cortes.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(ui): estado de la solicitud, pantalla de carga y error de sesión"
```

---

### Task 10: Panel del dueño, solicitudes y alumnos

**Files:**
- Modify (reescritura): `src/features/members/AdminHomePage.tsx`, `src/features/members/RequestsPage.tsx`, `src/features/members/MembersPage.tsx`

**Interfaces:**
- Consumes: `PageHeader`, `StatTile`, `EmptyState`, `Avatar`, `Skeleton`, `Card`, `Badge` (variantes `success`/`secondary`), `Button`, `Alert`; lógica existente (`useGymMembers`, `setMemberStatus`, `MEMBER_STATUS_LABEL`, `useSession`, `useRequiredUser`, `profileFromUser`).
- Produces: las mismas exportaciones. Comportamiento idéntico; solo cambia la presentación.

- [ ] **Step 1: Reescribir `AdminHomePage.tsx`**

```tsx
import { Inbox, Users } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatTile } from '@/components/StatTile'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'
import { useGymMembers } from './useGymMembers'

export function AdminHomePage() {
  const user = useRequiredUser()
  const { activeGym, activeGymId } = useSession()
  const { members, loading } = useGymMembers(activeGymId)
  const pending = members.filter((m) => m.status === 'pending').length
  const active = members.filter((m) => m.status === 'active').length
  const firstName = profileFromUser(user).displayName.split(' ')[0]

  return (
    <div>
      <PageHeader eyebrow={`Hola, ${firstName}`} title={activeGym?.name ?? 'Tu gimnasio'} />
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <StatTile
          to="/admin/solicitudes"
          icon={Inbox}
          value={loading ? null : pending}
          label="Solicitudes pendientes"
        />
        <StatTile to="/admin/alumnos" icon={Users} value={loading ? null : active} label="Alumnos activos" />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Reescribir `RequestsPage.tsx`**

```tsx
import { Inbox } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSession } from '@/features/session/SessionProvider'
import type { Member } from '@/lib/types'
import { setMemberStatus } from './membersApi'
import { useGymMembers } from './useGymMembers'

export function RequestsPage() {
  const { activeGymId } = useSession()
  const { members, loading, error } = useGymMembers(activeGymId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUid, setBusyUid] = useState<string | null>(null)

  const pending = members.filter((m) => m.status === 'pending')

  async function decide(member: Member, status: 'active' | 'rejected') {
    if (!activeGymId) return
    setBusyUid(member.uid)
    setActionError(null)
    try {
      await setMemberStatus(activeGymId, member.uid, status)
    } catch (e) {
      console.error(e)
      setActionError('No pudimos actualizar la solicitud. Intentá de nuevo.')
    } finally {
      setBusyUid(null)
    }
  }

  return (
    <div>
      <PageHeader title="Solicitudes" description="Aceptá o rechazá a quienes quieren sumarse a tu gimnasio." />
      <div className="grid gap-4">
        {(error || actionError) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? actionError}</AlertDescription>
          </Alert>
        )}
        {loading && (
          <div className="grid gap-3 md:grid-cols-2" aria-busy="true">
            <span className="sr-only">Cargando…</span>
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
        )}
        {!loading && !error && pending.length === 0 && (
          <EmptyState icon={Inbox} message="No hay solicitudes pendientes." />
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {pending.map((member) => (
            <li key={member.uid}>
              <Card className="h-full">
                <CardContent className="grid gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.displayName} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{member.displayName}</p>
                      <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      disabled={busyUid === member.uid}
                      aria-label={`Aceptar a ${member.displayName}`}
                      onClick={() => void decide(member, 'active')}
                    >
                      Aceptar
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busyUid === member.uid}
                      aria-label={`Rechazar a ${member.displayName}`}
                      onClick={() => void decide(member, 'rejected')}
                    >
                      Rechazar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Reescribir `MembersPage.tsx`**

```tsx
import { Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSession } from '@/features/session/SessionProvider'
import type { Member } from '@/lib/types'
import { setMemberStatus } from './membersApi'
import { MEMBER_STATUS_LABEL } from './statusLabels'
import { useGymMembers } from './useGymMembers'

export function MembersPage() {
  const { activeGymId } = useSession()
  const { members, loading, error } = useGymMembers(activeGymId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyUid, setBusyUid] = useState<string | null>(null)

  const students = members.filter((m) => m.status === 'active' || m.status === 'inactive')

  async function toggle(member: Member) {
    if (!activeGymId) return
    setBusyUid(member.uid)
    setActionError(null)
    try {
      await setMemberStatus(activeGymId, member.uid, member.status === 'active' ? 'inactive' : 'active')
    } catch (e) {
      console.error(e)
      setActionError('No pudimos actualizar al alumno. Intentá de nuevo.')
    } finally {
      setBusyUid(null)
    }
  }

  return (
    <div>
      <PageHeader title="Alumnos" description="Quienes ya forman parte de tu gimnasio." />
      <div className="grid gap-4">
        {(error || actionError) && (
          <Alert variant="destructive">
            <AlertDescription>{error ?? actionError}</AlertDescription>
          </Alert>
        )}
        {loading && (
          <div className="grid gap-3 md:grid-cols-2" aria-busy="true">
            <span className="sr-only">Cargando…</span>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        )}
        {!loading && !error && students.length === 0 && (
          <EmptyState
            icon={Users}
            message={
              <>
                Todavía no tenés alumnos. Aceptá solicitudes desde{' '}
                <Link to="/admin/solicitudes" className="font-semibold text-primary underline">
                  Solicitudes
                </Link>
                .
              </>
            }
          />
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {students.map((member) => (
            <li key={member.uid}>
              <Card className="h-full">
                <CardContent className="flex items-center gap-3">
                  <Avatar name={member.displayName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{member.displayName}</p>
                    <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                    <Badge variant={member.status === 'active' ? 'success' : 'secondary'} className="mt-1.5">
                      {MEMBER_STATUS_LABEL[member.status]}
                    </Badge>
                  </div>
                  <Button variant="outline" disabled={busyUid === member.uid} onClick={() => void toggle(member)}>
                    {member.status === 'active' ? 'Dar de baja' : 'Reactivar'}
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Verificar**

Run: `npm test && npm run build` → verde.
Run (entorno de Windows): `npm run test:e2e` → `3 passed` (cubre aceptar, rechazar, el `h1` con el nombre del gimnasio y el mensaje vacío exacto).
Run: `npm run capture:ui`; abrí con Read `celu/09-panel-con-solicitud.png`, `celu/10-solicitudes.png`, `celu/12-alumnos.png`, `compu/09-panel-con-solicitud.png`, `compu/10-solicitudes.png`, `compu/12-alumnos.png`. Confirmá: fichas con números naranjas grandes, tarjetas con avatar de iniciales, botón "Aceptar" naranja y "Rechazar" con borde, 2 columnas en compu, etiqueta verde "Activo", nada tapado por la barra inferior en celular.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(ui): panel del dueño, solicitudes y alumnos con avatares y fichas"
```

---

### Task 11: Inicio del alumno

**Files:**
- Modify (reescritura): `src/features/members/MemberHomePage.tsx`

**Interfaces:**
- Consumes: `PageHeader`, `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `Badge`; `useRequiredUser`, `useSession`, `profileFromUser`.
- Produces: `<MemberHomePage />`: un único elemento con el texto "Hola, <nombre>" (el `<h1>`).

- [ ] **Step 1: Reescribir `MemberHomePage.tsx`**

```tsx
import { CalendarClock, Dumbbell, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'

function ComingSoonCard({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-lg font-bold">{title}</p>
            <Badge variant="secondary">Próximamente</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function MemberHomePage() {
  const user = useRequiredUser()
  const { activeGym } = useSession()

  return (
    <div>
      <PageHeader title={`Hola, ${profileFromUser(user).displayName}`} description="Bienvenido a tu gimnasio." />
      <div className="grid gap-4">
        <Card className="relative">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-primary" />
          <CardHeader>
            <CardTitle>{activeGym?.name}</CardTitle>
            <CardDescription>Ya sos parte del gimnasio.</CardDescription>
          </CardHeader>
        </Card>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          <ComingSoonCard icon={Dumbbell} title="Tu rutina" text="Muy pronto vas a ver acá tu rutina del día." />
          <ComingSoonCard
            icon={CalendarClock}
            title="Tu cuota"
            text="Muy pronto vas a ver el estado y el vencimiento de tu cuota."
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verificar**

Run: `npm test && npm run build` → verde.
Run (entorno de Windows): `npm run test:e2e` → `3 passed` (el primer test termina esperando "Hola, Alumna Uno").
Run: `npm run capture:ui`; abrí con Read `celu/14-inicio-alumno.png` y `compu/14-inicio-alumno.png`. Confirmá: saludo grande, tarjeta del gimnasio con franja naranja, dos tarjetas "Próximamente" (en una columna en celular y dos en compu).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat(ui): inicio del alumno con tarjetas de rutina y cuota próximamente"
```

---

### Task 12: Verificación final, documentación y revisión visual

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: README actualizado y evidencia de verificación completa.

- [ ] **Step 1: Actualizar el README**

En la tabla de la sección "Pruebas" de `README.md`, agregá la fila:
```
| `npm run capture:ui` | Captura cada pantalla en tamaño celu y compu en `.superpowers/ui-shots/` (no se sube al repositorio) para revisar el diseño |
```
Y en la sección "Diseño y planes" agregá una línea:
```
El diseño visual (paleta, tipografía, navegación y pantallas) está en `docs/superpowers/specs/2026-10-29-rediseno-ui-design.md`.
```

- [ ] **Step 1b: Alinear el spec con el valor real de `--input`**

En `docs/superpowers/specs/2026-10-29-rediseno-ui-design.md`, en la tabla de la sección 3.1, reemplazá la fila
`| `--input` | `#2a2f38` | Borde de campos |`
por
`| `--input` | `#656d7b` | Borde de campos (contraste ≥ 3:1 contra fondo y tarjeta, verificado por test) |`

- [ ] **Step 2: Verificación completa (una por una, con el entorno de Windows de las Global Constraints)**

Run: `npm test` → todo en verde (los 29 originales + los nuevos de contraste, componentes base, avatar, piezas y navegación).
Run: `npm run build` → sin errores de TypeScript.
Run: `ls dist/assets | grep -iE "archivo|geist"` → un solo `archivo-latin-wdth-normal-*.woff2` y un solo `geist-latin-wght-normal-*.woff2`.
Run: `npm run test:rules` → `Tests  35 passed (35)` (no cambió nada de reglas; confirma que no se rompió).
Run: `npm run test:e2e` → `3 passed`.
Run: `npm run capture:ui` → `2 passed`; 28 PNG en `.superpowers/ui-shots/`.
Después de cada comando de emuladores verificá que los puertos 8085, 9099 y 5174 queden libres.

- [ ] **Step 3: Revisión visual de las 28 capturas**

Abrí con Read cada PNG de `.superpowers/ui-shots/celu/` y `.superpowers/ui-shots/compu/` (y, para comparar, los equivalentes de `.superpowers/ui-shots-antes/` si existen). Para cada pantalla anotá en el reporte, con el nombre del archivo, cualquier problema de: texto cortado o desbordado, contenido tapado por la barra inferior o el menú lateral, desalineaciones, contraste pobre, espacios vacíos raros, elementos que se superponen. Si encontrás un problema **claro y chico** (por ejemplo un margen o un `truncate` que falta), corregilo en el archivo correspondiente, volvé a correr `npm test`, `npm run build` y `npm run test:e2e`, y hacé un commit aparte `fix(ui): <qué>`. Si el problema es de diseño o grande, **no lo arregles**: reportalo.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "docs: README con el script de capturas y el diseño visual"
```

---

## Notas de ejecución

- Las **capturas no se suben** al repositorio (`.superpowers/` está ignorado). Antes de mergear a `main` se le muestran al usuario.
- El **merge a `main` y el `git push`** quedan fuera de este plan: los decide el usuario al final.
- Si un E2E falla tras un cambio de UI, el culpable casi siempre es un selector de las Global Constraints (texto duplicado, encabezado extra con el nombre del gimnasio, etiqueta que contiene "Nombre"/"Email"/"Contraseña"). Corregir el componente, **no** el test.
