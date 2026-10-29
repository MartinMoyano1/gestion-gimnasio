# Plan 1: Base, Auth, Gimnasios y Solicitudes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar funcionando la PWA con login, creación de gimnasios, búsqueda y solicitud de ingreso de alumnos, y aprobación por el dueño, con reglas de seguridad de Firestore probadas.

**Architecture:** SPA React + Vite instalable como PWA. Todo el backend es Firebase (Auth + Firestore) sin Cloud Functions; las reglas de seguridad son la única validación del servidor y se prueban con el emulador. El rol sale de la relación con cada gimnasio (dueño = `gym.ownerUid`, alumno = documento en `gyms/{id}/members/{uid}`). Una función pura `resolveHome` decide a qué pantalla va cada usuario.

**Tech Stack:** React 19, Vite 8, TypeScript 7, Tailwind 4 + shadcn/ui (preset `radix-nova`), vite-plugin-pwa 2, Firebase JS SDK 13, react-router-dom 7, Vitest 5, Playwright, Firebase Emulator Suite.

**Spec:** `docs/superpowers/specs/2026-10-29-gestion-gimnasio-design.md`

> Este es el **Plan 1 de 3**. Plan 2 = panel de cuotas y pagos. Plan 3 = rutinas, registros de entrenamiento, gráficos, pulido de UI y despliegue a Hosting. Este plan cubre las etapas 1 a 3 del orden de construcción del spec.

## Global Constraints

- Stack del spec: React + Vite + TypeScript, `vite-plugin-pwa`, Tailwind + shadcn/ui. Recharts llega en el Plan 3.
- Firebase en plan **Spark**: Authentication, Firestore, Hosting. **Sin Cloud Functions ni backend propio.**
- Idioma: español con voseo argentino ("Ingresá", "Elegí", "tenés"). Moneda `ARS`, locale `es-AR`.
- El rol sale de la relación con cada gimnasio; no existe rol global.
- Estados de membresía: `pendiente | activo | rechazado | inactivo` (en código: `pending | active | rejected | inactive`).
- Mobile-first: zonas táctiles de al menos 44 px (`h-11`); el input usa `text-base` para que iOS no haga zoom.
- Versiones validadas para este plan: Node 24, npm 11, Java 21 (solo para el emulador de Firestore).
- Los emuladores usan los puertos 8085 (Firestore) y 9099 (Auth): `npm run test:rules` y `npm run test:e2e` **no se pueden correr a la vez**.
- Proyecto de emuladores: `demo-gimnasio` (el prefijo `demo-` evita pedir credenciales reales).

### Desvíos respecto del spec (se documentan en la Tarea 12)

1. `users/{uid}` no se crea todavía: ninguna pantalla lo necesita. Se agrega cuando una feature lo requiera.
2. El documento `gyms/{id}` es legible completo (nombre, cuota, etc.) por cualquier usuario autenticado, no solo el nombre.
3. `members/{uid}` guarda además `uid` y una copia de `displayName`, `email`, `photoURL`, para que el dueño liste alumnos sin leer perfiles ajenos y para consultar "mis membresías" con una consulta `collectionGroup`.
4. `gyms/{id}` guarda `createdAt`.

## File Structure

```
.env.example                       variables de Firebase (sin valores)
.env.emulator                      VITE_USE_EMULATORS=true (modo de Vite "emulator")
.firebaserc                        proyecto real por defecto (lo crea `firebase use --add`)
firebase.json                      reglas, índices y puertos de emuladores
firestore.rules                    reglas de seguridad
firestore.indexes.json             índice collection-group de members.uid
index.html, vite.config.ts, pwa-assets.config.ts
tsconfig.json / tsconfig.app.json / tsconfig.node.json
vitest.rules.config.ts, playwright.config.ts
public/logo.svg (+ íconos PWA generados)
tests/rules/firestore.rules.test.ts
e2e/join-flow.spec.ts
src/
  main.tsx, App.tsx, index.css, test-setup.ts, vite-env.d.ts
  lib/
    firebase.ts                    app, auth, db (emuladores y caché offline)
    types.ts                       Gym, Member, MemberStatus
    home.ts (+ .test.ts)           resolveHome: a qué pantalla va cada usuario
    utils.ts                       cn() (generado por shadcn)
  components/
    ui/                            shadcn (button, card, input, label, badge, alert)
    AppShell.tsx                   cabecera, selector de gimnasio, nav del dueño
    OfflineBanner.tsx (+ .test)    aviso "sin conexión"
    FullScreenLoader.tsx
  features/
    auth/   auth-context.tsx, authApi.ts, authErrors.ts (+ test), LoginPage.tsx
    session/ SessionProvider.tsx, GymSwitcher.tsx, routing.tsx
    gyms/   gymForm.ts (+ test), gymSearch.ts (+ test), gymsApi.ts, GymFormView.tsx,
            CreateGymPage.tsx, JoinGymPage.tsx, GymSettingsPage.tsx, OnboardingPage.tsx
    members/ membersApi.ts, useGymMembers.ts, statusLabels.ts, StatusPage.tsx,
             RequestsPage.tsx, MembersPage.tsx, AdminHomePage.tsx, OwnerNav.tsx,
             MemberHomePage.tsx
```

---

### Task 1: Prerrequisitos manuales (Java y proyecto Firebase)

**Files:** ninguno (se hace fuera del repo).

**Interfaces:**
- Produces: `java` 21+ en el PATH, un proyecto Firebase con Auth y Firestore habilitados, y estos 4 valores de la app web: `apiKey`, `authDomain`, `projectId`, `appId` (los usa la Tarea 3).

- [ ] **Step 1: Instalar Java 21 (lo necesita el emulador de Firestore)**

Run (PowerShell): `winget install EclipseAdoptium.Temurin.21.JDK`
Cerrá y volvé a abrir la terminal, luego:
Run: `java -version`
Expected: una línea que contiene `21.` (por ejemplo `openjdk version "21.0.12"`).

- [ ] **Step 2: Crear el proyecto en Firebase (consola web)**

1. https://console.firebase.google.com → **Agregar proyecto** → nombre `gestion-gimnasio` → desactivá Google Analytics → Crear. Dejalo en plan **Spark** (gratis, no pide tarjeta).
2. **Compilación → Authentication → Comenzar → Método de acceso**: habilitá **Google** (elegí tu email como correo de asistencia) y **Correo electrónico/contraseña**.
3. **Compilación → Firestore Database → Crear base de datos** → ubicación `southamerica-east1` (São Paulo) → **modo producción**.
4. **Configuración del proyecto (engranaje) → Tus apps → `</>` Web** → apodo `web` → **no** marques Hosting → Registrar. Copiá del objeto `firebaseConfig` los valores `apiKey`, `authDomain`, `projectId` y `appId`.

- [ ] **Step 3: Verificar**

Tenés Java 21 y los 4 valores anotados. No hay commit en esta tarea.

---

### Task 2: Andamiaje del proyecto (Vite, TypeScript, Tailwind, shadcn, PWA)

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `pwa-assets.config.ts`, `index.html`, `public/logo.svg`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test-setup.ts`, `src/App.test.tsx`
- Modify: `.gitignore`
- Generated: `public/*.png`, `public/favicon.ico`, `src/components/ui/*`, `src/lib/utils.ts`, `components.json`

**Interfaces:**
- Produces: alias `@/` → `src/`; `npm test` (Vitest + jsdom), `npm run build`; componentes shadcn `Button` (+ `buttonVariants`), `Card*`, `Input`, `Label`, `Badge`, `Alert*`; `cn()` en `@/lib/utils`.

Esta secuencia se validó en una carpeta de prueba con las versiones actuales.

- [ ] **Step 1: Crear `package.json`**

```json
{
  "name": "gestion-gimnasio",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "generate-pwa-assets": "pwa-assets-generator"
  }
}
```

- [ ] **Step 2: Instalar dependencias**

Run:
```bash
npm install react react-dom react-router-dom firebase
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/node tailwindcss @tailwindcss/vite vite-plugin-pwa workbox-build workbox-window @vite-pwa/assets-generator vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```
Expected: termina sin errores. Pueden aparecer avisos `npm warn install-scripts` sobre `@firebase/util` y `protobufjs`; son informativos, ignoralos.

- [ ] **Step 3: Crear los `tsconfig`**

`tsconfig.json`:
```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }],
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

`tsconfig.app.json`:
```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "types": ["vite/client", "vite-plugin-pwa/client", "vitest/globals", "@testing-library/jest-dom"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

`tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "types": ["node"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true
  },
  "include": [
    "vite.config.ts",
    "vitest.rules.config.ts",
    "pwa-assets.config.ts",
    "playwright.config.ts",
    "tests",
    "e2e"
  ]
}
```
(Los archivos que todavía no existen en `include` no dan error; se crean en tareas posteriores.)

- [ ] **Step 4: Crear `vite.config.ts` y `pwa-assets.config.ts`**

`vite.config.ts`:
```ts
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Gestión Gimnasio',
        short_name: 'Gimnasio',
        description: 'Gestión de cuotas, rutinas y seguimiento para gimnasios',
        lang: 'es-AR',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
```

`pwa-assets.config.ts`:
```ts
import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  preset,
  images: ['public/logo.svg'],
})
```

- [ ] **Step 5: Crear el logo, `index.html` y los archivos de `src/`**

`public/logo.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#0f172a"/>
  <g fill="#f97316">
    <rect x="96" y="216" width="40" height="80" rx="8"/>
    <rect x="144" y="176" width="40" height="160" rx="8"/>
    <rect x="184" y="240" width="144" height="32"/>
    <rect x="328" y="176" width="40" height="160" rx="8"/>
    <rect x="376" y="216" width="40" height="80" rx="8"/>
  </g>
</svg>
```

`index.html`:
```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/logo.svg" sizes="any" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#0f172a" />
    <title>Gestión Gimnasio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/index.css`:
```css
@import "tailwindcss";
```

`src/main.tsx`:
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

`src/App.tsx`:
```tsx
export function App() {
  return <h1 className="p-4 text-2xl font-bold">Gestión Gimnasio</h1>
}
```

`src/test-setup.ts`:
```ts
import '@testing-library/jest-dom/vitest'
```

`src/App.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { App } from './App'

test('muestra el título', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Gestión Gimnasio' })).toBeInTheDocument()
})
```

- [ ] **Step 6: Generar los íconos PWA**

Run: `npx pwa-assets-generator`
Expected: `PWA assets generated`; en `public/` aparecen `favicon.ico`, `pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`.

- [ ] **Step 7: Inicializar shadcn/ui y agregar componentes**

Run:
```bash
npx shadcn@latest init -y -t vite -b radix -p nova --css-variables
npx shadcn@latest add card input label badge alert -y
```
Expected: crea `components.json`, `src/lib/utils.ts`, `src/components/ui/{button,card,input,label,badge,alert}.tsx` y agrega imports a `src/index.css`.

Nota: shadcn 4.x importa `cn` desde el paquete `cn` (mantenido por el propio shadcn, repo `shadcn-ui/cn`) y lo agrega a `dependencies`. Es lo esperado; no lo reemplaces.

- [ ] **Step 8: Ajustar tamaños táctiles y color primario**

1. `src/components/ui/button.tsx`: en `size`, cambiá la entrada `default` de `h-8` a `h-11` (y `px-2.5` a `px-4`), y la entrada `lg` de `h-9` a `h-12`.
2. `src/components/ui/input.tsx`: cambiá `h-8` por `h-11` en la primera cadena de clases.
3. `src/index.css`, dentro del bloque `:root { ... }` (no el `.dark`): reemplazá
   - `--primary: oklch(0.205 0 0);` por `--primary: oklch(0.553 0.195 38.402);` (naranja, contraste 5:1 con el texto blanco)
   - `--ring: oklch(0.708 0 0);` por `--ring: oklch(0.553 0.195 38.402);`

- [ ] **Step 9: Actualizar `.gitignore`**

Reemplazá el contenido por:
```
node_modules/
dist/
dev-dist/
.firebase/
.env
.env.*
!.env.example
!.env.emulator
*.log
firebase-debug.log
firestore-debug.log
ui-debug.log
*.tsbuildinfo
playwright-report/
test-results/
.DS_Store
```

- [ ] **Step 10: Verificar tests y build**

Run: `npm test`
Expected: `Tests  1 passed (1)`.
Run: `npm run build`
Expected: termina con `PWA v2.0.0 ... files generated dist/sw.js` y sin errores de TypeScript.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "chore: andamiaje Vite + React + Tailwind + shadcn + PWA"
```

---

### Task 3: Configuración de Firebase y emuladores

**Files:**
- Create: `.env.example`, `.env.emulator`, `.env.local` (no se commitea), `firebase.json`, `firestore.rules` (base), `firestore.indexes.json`, `src/vite-env.d.ts`, `src/lib/firebase.ts`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: los 4 valores de la Tarea 1.
- Produces: `import { auth, db } from '@/lib/firebase'` (`Auth` y `Firestore`); scripts `npm run emulators` y `npm run dev:emu`. En modo `emulator` la app usa los emuladores locales y caché en memoria; en modo normal usa el proyecto real con caché persistente multi-pestaña.

- [ ] **Step 1: Instalar firebase-tools**

Run: `npm install -D firebase-tools`
Expected: sin errores.

- [ ] **Step 2: Crear archivos de entorno**

`.env.example`:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

`.env.emulator`:
```
VITE_USE_EMULATORS=true
```

`.env.local` (copiá `.env.example` y completá con los valores de la Tarea 1; este archivo está ignorado por git).

- [ ] **Step 3: Crear `firebase.json`, índices y reglas base**

`firebase.json`:
```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "emulators": {
    "auth": { "host": "127.0.0.1", "port": 9099 },
    "firestore": { "host": "127.0.0.1", "port": 8085 },
    "ui": { "enabled": false }
  }
}
```

`firestore.indexes.json` (habilita consultar `members` por `uid` en todos los gimnasios):
```json
{
  "indexes": [],
  "fieldOverrides": [
    {
      "collectionGroup": "members",
      "fieldPath": "uid",
      "indexes": [
        { "order": "ASCENDING", "queryScope": "COLLECTION" },
        { "order": "ASCENDING", "queryScope": "COLLECTION_GROUP" }
      ]
    }
  ]
}
```

`firestore.rules` (base que deniega todo; la Tarea 6 lo reemplaza):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

- [ ] **Step 4: Tipar las variables de entorno**

`src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_EMULATORS?: string
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_APP_ID: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

- [ ] **Step 5: Crear `src/lib/firebase.ts`**

```ts
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true'

const app = initializeApp(
  useEmulators
    ? { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-gimnasio', appId: 'demo-app' }
    : {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      },
)

export const auth = getAuth(app)

// Con emuladores se usa caché en memoria para que cada corrida arranque limpia.
// En producción la caché persistente deja usar la app sin señal y sincroniza al volver.
export const db = initializeFirestore(app, {
  localCache: useEmulators
    ? memoryLocalCache()
    : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8085)
}
```

- [ ] **Step 6: Agregar scripts a `package.json`**

Dentro de `"scripts"` agregá:
```json
    "dev:emu": "vite --mode emulator",
    "emulators": "firebase emulators:start --only auth,firestore --project demo-gimnasio",
```

- [ ] **Step 7: Vincular el proyecto real (lo hacés vos en tu terminal, es interactivo)**

Run: `npx firebase login` (abre el navegador) y luego `npx firebase use --add`
Elegí el proyecto `gestion-gimnasio`, alias `default`. Se crea `.firebaserc`.

- [ ] **Step 8: Verificar que el emulador de Firestore arranca**

Run: `npx firebase emulators:exec --only firestore --project demo-gimnasio "node -e \"console.log('emulador ok')\""`
Expected: la primera vez descarga el emulador (~60 MB); la salida incluye `emulador ok`. Si dice que falta Java, repetí el Step 1 de la Tarea 1.
Run: `npm run build`
Expected: sin errores de TypeScript.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: configuración de Firebase, emuladores y entorno"
```

---

### Task 4: Tipos de dominio y `resolveHome` (TDD)

**Files:**
- Create: `src/lib/types.ts`, `src/lib/home.ts`
- Test: `src/lib/home.test.ts`

**Interfaces:**
- Produces:
  - `type MemberStatus = 'pending' | 'active' | 'rejected' | 'inactive'`
  - `interface Gym { id: string; name: string; ownerUid: string; monthlyFee: number; currency: string; reminderDays: number }`
  - `interface Member { uid: string; status: MemberStatus; displayName: string; email: string; photoURL: string | null; joinedAt: Date | null; paidUntil: Date | null }`
  - `interface MembershipRef { gymId: string; status: MemberStatus }`
  - `type HomeTarget = { kind: 'onboarding' } | { kind: 'owner'; gymId: string } | { kind: 'member'; gymId: string } | { kind: 'pending'; gymId: string } | { kind: 'blocked'; gymId: string; status: 'rejected' | 'inactive' }`
  - `resolveHome(input: { ownedGymIds: string[]; memberships: MembershipRef[]; preferredGymId: string | null }): HomeTarget`

- [ ] **Step 1: Crear `src/lib/types.ts`**

```ts
export type MemberStatus = 'pending' | 'active' | 'rejected' | 'inactive'

export interface Gym {
  id: string
  name: string
  ownerUid: string
  monthlyFee: number
  currency: string
  reminderDays: number
}

export interface Member {
  uid: string
  status: MemberStatus
  displayName: string
  email: string
  photoURL: string | null
  joinedAt: Date | null
  paidUntil: Date | null
}
```

- [ ] **Step 2: Escribir el test que falla**

`src/lib/home.test.ts`:
```ts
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
```

- [ ] **Step 3: Ejecutar y verificar que falla**

Run: `npx vitest run src/lib/home.test.ts`
Expected: FAIL — `Failed to resolve import "./home"`.

- [ ] **Step 4: Implementar `src/lib/home.ts`**

```ts
import type { MemberStatus } from './types'

export interface MembershipRef {
  gymId: string
  status: MemberStatus
}

export type HomeTarget =
  | { kind: 'onboarding' }
  | { kind: 'owner'; gymId: string }
  | { kind: 'member'; gymId: string }
  | { kind: 'pending'; gymId: string }
  | { kind: 'blocked'; gymId: string; status: 'rejected' | 'inactive' }

interface ResolveHomeInput {
  ownedGymIds: string[]
  memberships: MembershipRef[]
  preferredGymId: string | null
}

const STATUS_RANK: Record<MemberStatus, number> = {
  active: 0,
  pending: 1,
  rejected: 2,
  inactive: 3,
}

export function resolveHome({ ownedGymIds, memberships, preferredGymId }: ResolveHomeInput): HomeTarget {
  const targetFor = (gymId: string): HomeTarget | null => {
    if (ownedGymIds.includes(gymId)) return { kind: 'owner', gymId }
    const membership = memberships.find((m) => m.gymId === gymId)
    if (!membership) return null
    switch (membership.status) {
      case 'active':
        return { kind: 'member', gymId }
      case 'pending':
        return { kind: 'pending', gymId }
      default:
        return { kind: 'blocked', gymId, status: membership.status }
    }
  }

  if (preferredGymId) {
    const preferred = targetFor(preferredGymId)
    if (preferred) return preferred
  }

  const ordered = [
    ...ownedGymIds,
    ...[...memberships].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]).map((m) => m.gymId),
  ]
  for (const gymId of ordered) {
    const target = targetFor(gymId)
    if (target) return target
  }
  return { kind: 'onboarding' }
}
```

- [ ] **Step 5: Ejecutar y verificar que pasa**

Run: `npx vitest run src/lib/home.test.ts`
Expected: `Tests  11 passed (11)`.

- [ ] **Step 6: Commit**

```bash
git add src/lib
git commit -m "feat: tipos de dominio y resolveHome"
```

---

### Task 5: Validación del formulario de gimnasio y búsqueda (TDD)

**Files:**
- Create: `src/features/gyms/gymForm.ts`, `src/features/gyms/gymSearch.ts`
- Test: `src/features/gyms/gymForm.test.ts`, `src/features/gyms/gymSearch.test.ts`

**Interfaces:**
- Consumes: `Gym` de `@/lib/types`.
- Produces:
  - `interface GymFormInput { name: string; monthlyFee: string; reminderDays: string }`
  - `interface GymFormValue { name: string; monthlyFee: number; reminderDays: number }`
  - `type GymFormErrors = Partial<Record<keyof GymFormInput, string>>`
  - `parseGymForm(input: GymFormInput): { ok: true; value: GymFormValue } | { ok: false; errors: GymFormErrors }`
  - `filterGyms(gyms: Gym[], term: string): Gym[]` (ignora mayúsculas y acentos)

- [ ] **Step 1: Escribir los tests que fallan**

`src/features/gyms/gymForm.test.ts`:
```ts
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
```

`src/features/gyms/gymSearch.test.ts`:
```ts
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
```

- [ ] **Step 2: Ejecutar y verificar que fallan**

Run: `npx vitest run src/features/gyms`
Expected: FAIL — `Failed to resolve import "./gymForm"` y `"./gymSearch"`.

- [ ] **Step 3: Implementar `gymForm.ts`**

```ts
export interface GymFormInput {
  name: string
  monthlyFee: string
  reminderDays: string
}

export interface GymFormValue {
  name: string
  monthlyFee: number
  reminderDays: number
}

export type GymFormErrors = Partial<Record<keyof GymFormInput, string>>

export type GymFormResult = { ok: true; value: GymFormValue } | { ok: false; errors: GymFormErrors }

function toNumber(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? NaN : Number(trimmed)
}

export function parseGymForm(input: GymFormInput): GymFormResult {
  const errors: GymFormErrors = {}

  const name = input.name.trim()
  if (name.length < 2 || name.length > 60) {
    errors.name = 'El nombre debe tener entre 2 y 60 caracteres.'
  }

  const monthlyFee = toNumber(input.monthlyFee)
  if (!Number.isFinite(monthlyFee) || monthlyFee < 0 || monthlyFee > 10_000_000) {
    errors.monthlyFee = 'Ingresá un monto válido (entre 0 y 10.000.000).'
  }

  const reminderDays = toNumber(input.reminderDays)
  if (!Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > 30) {
    errors.reminderDays = 'Ingresá un número entero de días entre 0 y 30.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, value: { name, monthlyFee, reminderDays } }
}
```

- [ ] **Step 4: Implementar `gymSearch.ts`**

```ts
import type { Gym } from '@/lib/types'

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filterGyms(gyms: Gym[], term: string): Gym[] {
  const needle = normalize(term)
  if (!needle) return gyms
  return gyms.filter((gym) => normalize(gym.name).includes(needle))
}
```

- [ ] **Step 5: Ejecutar y verificar que pasan**

Run: `npx vitest run src/features/gyms`
Expected: `Tests  12 passed (12)`.

- [ ] **Step 6: Commit**

```bash
git add src/features/gyms
git commit -m "feat: validación del formulario de gimnasio y búsqueda sin acentos"
```

---

### Task 6: Reglas de seguridad de Firestore (TDD con emulador)

**Files:**
- Create: `vitest.rules.config.ts`, `tests/rules/firestore.rules.test.ts`
- Modify: `firestore.rules`, `package.json` (script `test:rules`)

**Interfaces:**
- Consumes: `firebase.json` y `firestore.rules` de la Tarea 3.
- Produces: `npm run test:rules`. Reglas que garantizan: cualquier usuario autenticado lee gimnasios; solo el dueño edita su gimnasio; el alumno solo crea su propia solicitud `pending` y puede cancelarla mientras esté pendiente; solo el dueño cambia `status` y `paidUntil`; un alumno solo lee su propia membresía; el dueño lee todos los miembros de su gimnasio.

- [ ] **Step 1: Instalar la librería de pruebas de reglas**

Run: `npm install -D @firebase/rules-unit-testing`
Expected: sin errores.

- [ ] **Step 2: Crear la configuración de Vitest para reglas**

`vitest.rules.config.ts`:
```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20_000,
    fileParallelism: false,
  },
})
```

En `package.json`, dentro de `"scripts"`, agregá:
```json
    "test:rules": "firebase emulators:exec --only firestore --project demo-gimnasio \"vitest run --config vitest.rules.config.ts\"",
```

- [ ] **Step 3: Escribir los tests de reglas**

`tests/rules/firestore.rules.test.ts`:
```ts
import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gimnasio',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  })
})

afterAll(async () => {
  await env.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
})

const dbOf = (uid: string) => env.authenticatedContext(uid).firestore()
const anonDb = () => env.unauthenticatedContext().firestore()

async function seedGym(gymId: string, ownerUid: string) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'gyms', gymId), {
      name: `Gym ${gymId}`,
      ownerUid,
      monthlyFee: 20000,
      currency: 'ARS',
      reminderDays: 7,
      createdAt: Timestamp.now(),
    })
  })
}

async function seedMember(gymId: string, uid: string, status = 'pending') {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'gyms', gymId, 'members', uid), {
      uid,
      status,
      displayName: uid,
      email: `${uid}@test.com`,
      photoURL: null,
      joinedAt: Timestamp.now(),
      paidUntil: null,
    })
  })
}

const newGym = (ownerUid: string, overrides: Record<string, unknown> = {}) => ({
  name: 'Gimnasio Nuevo',
  ownerUid,
  monthlyFee: 15000,
  currency: 'ARS',
  reminderDays: 7,
  createdAt: serverTimestamp(),
  ...overrides,
})

const newMember = (uid: string, overrides: Record<string, unknown> = {}) => ({
  uid,
  status: 'pending',
  displayName: 'Ana',
  email: 'ana@test.com',
  photoURL: null,
  joinedAt: serverTimestamp(),
  paidUntil: null,
  ...overrides,
})

describe('gyms', () => {
  test('sin sesión no se puede leer un gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(getDoc(doc(anonDb(), 'gyms', 'g1')))
  })

  test('con sesión se puede leer y listar gimnasios', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(getDoc(doc(dbOf('ana'), 'gyms', 'g1')))
    await assertSucceeds(getDocs(collection(dbOf('ana'), 'gyms')))
  })

  test('se puede crear un gimnasio a nombre propio', async () => {
    await assertSucceeds(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a')))
  })

  test('no se puede crear un gimnasio a nombre de otro usuario', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('otro')))
  })

  test('rechaza una cuota negativa', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { monthlyFee: -1 })))
  })

  test('rechaza campos que no existen en el modelo', async () => {
    await assertFails(setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { isAdmin: true })))
  })

  test('rechaza un createdAt que no es la hora del servidor', async () => {
    await assertFails(
      setDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), newGym('owner-a', { createdAt: Timestamp.now() })),
    )
  })

  test('el dueño puede editar su gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { name: 'Otro nombre', monthlyFee: 25000 }))
  })

  test('otro usuario no puede editar el gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-b'), 'gyms', 'g1'), { monthlyFee: 1 }))
  })

  test('el dueño no puede transferir el gimnasio cambiando ownerUid', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { ownerUid: 'ana' }))
  })

  test('el dueño no puede guardar datos inválidos', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1'), { reminderDays: 99 }))
  })

  test('nadie puede borrar un gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(deleteDoc(doc(dbOf('owner-a'), 'gyms', 'g1')))
  })
})

describe('members: alta de solicitud', () => {
  test('el alumno puede pedir unirse con estado pending', async () => {
    await seedGym('g1', 'owner-a')
    await assertSucceeds(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana')))
  })

  test('no se puede pedir unirse a un gimnasio que no existe', async () => {
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'nope', 'members', 'ana'), newMember('ana')))
  })

  test('no se puede crear la solicitud ya aprobada', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { status: 'active' })),
    )
  })

  test('no se puede crear la solicitud con una fecha de pago', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(
        doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'),
        newMember('ana', { paidUntil: Timestamp.fromDate(new Date('2030-01-01')) }),
      ),
    )
  })

  test('no se puede crear la solicitud en nombre de otro usuario', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'beto'), newMember('beto')))
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('beto')))
  })

  test('no se pueden agregar campos extra', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { role: 'owner' })),
    )
  })

  test('joinedAt debe ser la hora del servidor', async () => {
    await seedGym('g1', 'owner-a')
    await assertFails(
      setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana', { joinedAt: Timestamp.now() })),
    )
  })
})

describe('members: lectura', () => {
  test('el alumno lee su propia membresía', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(getDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('un alumno no lee la membresía de otro', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'beto')
    await assertFails(getDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'beto')))
  })

  test('un alumno no puede listar todos los miembros del gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(getDocs(collection(dbOf('ana'), 'gyms', 'g1', 'members')))
  })

  test('el dueño lee y lista los miembros de su gimnasio', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(getDocs(collection(dbOf('owner-a'), 'gyms', 'g1', 'members')))
    await assertSucceeds(getDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el dueño de otro gimnasio no ve los miembros', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await assertFails(getDocs(collection(dbOf('owner-b'), 'gyms', 'g1', 'members')))
    await assertFails(getDoc(doc(dbOf('owner-b'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('collectionGroup: cada usuario solo consulta sus propias membresías', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await seedMember('g2', 'ana')
    await seedMember('g1', 'beto')
    const db = dbOf('ana')
    await assertSucceeds(getDocs(query(collectionGroup(db, 'members'), where('uid', '==', 'ana'))))
    await assertFails(getDocs(query(collectionGroup(db, 'members'), where('uid', '==', 'beto'))))
    await assertFails(getDocs(collectionGroup(db, 'members')))
  })
})

describe('members: modificación', () => {
  test('el alumno no puede aprobarse a sí mismo', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
  })

  test('el alumno no puede cambiar su fecha de vencimiento', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertFails(
      updateDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), {
        paidUntil: Timestamp.fromDate(new Date('2099-01-01')),
      }),
    )
  })

  test('un alumno rechazado no puede volver a pedir ingreso', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'rejected')
    await assertFails(setDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana'), newMember('ana')))
  })

  test('el alumno puede cancelar su solicitud mientras está pendiente', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'pending')
    await assertSucceeds(deleteDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el alumno no puede borrar una membresía activa', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertFails(deleteDoc(doc(dbOf('ana'), 'gyms', 'g1', 'members', 'ana')))
  })

  test('el dueño puede aceptar y rechazar solicitudes', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
    await assertSucceeds(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'rejected' }))
  })

  test('el dueño puede registrar la fecha de vencimiento', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana', 'active')
    await assertSucceeds(
      updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), {
        paidUntil: Timestamp.fromDate(new Date('2030-01-31')),
      }),
    )
  })

  test('el dueño no puede alterar los datos personales del alumno', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { displayName: 'Otro' }))
  })

  test('el dueño no puede usar un estado inventado', async () => {
    await seedGym('g1', 'owner-a')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-a'), 'gyms', 'g1', 'members', 'ana'), { status: 'banned' }))
  })

  test('el dueño de otro gimnasio no puede aceptar solicitudes ajenas', async () => {
    await seedGym('g1', 'owner-a')
    await seedGym('g2', 'owner-b')
    await seedMember('g1', 'ana')
    await assertFails(updateDoc(doc(dbOf('owner-b'), 'gyms', 'g1', 'members', 'ana'), { status: 'active' }))
  })
})
```

- [ ] **Step 4: Ejecutar y verificar que fallan**

Run: `npm run test:rules`
Expected: los 10 tests que esperan que la operación se permita FALLAN (las reglas base deniegan todo); los tests que esperan un rechazo pasan. Resultado: `10 failed | 25 passed (35)`.

- [ ] **Step 5: Escribir las reglas reales**

Reemplazá `firestore.rules` por:
```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() {
      return request.auth != null;
    }

    function isGymOwner(gymId) {
      let gymPath = /databases/$(database)/documents/gyms/$(gymId);
      return signedIn()
        && exists(gymPath)
        && get(gymPath).data.ownerUid == request.auth.uid;
    }

    function validGym(d) {
      return d.keys().hasOnly(['name', 'ownerUid', 'monthlyFee', 'currency', 'reminderDays', 'createdAt'])
        && d.keys().hasAll(['name', 'ownerUid', 'monthlyFee', 'currency', 'reminderDays', 'createdAt'])
        && d.name is string && d.name.size() >= 2 && d.name.size() <= 60
        && d.monthlyFee is number && d.monthlyFee >= 0 && d.monthlyFee <= 10000000
        && d.currency is string && d.currency.size() == 3
        && d.reminderDays is int && d.reminderDays >= 0 && d.reminderDays <= 30;
    }

    function validNewMember(d, uid) {
      return d.keys().hasOnly(['uid', 'status', 'displayName', 'email', 'photoURL', 'joinedAt', 'paidUntil'])
        && d.keys().hasAll(['uid', 'status', 'displayName', 'email', 'photoURL', 'joinedAt', 'paidUntil'])
        && d.uid == uid
        && d.status == 'pending'
        && d.paidUntil == null
        && d.joinedAt == request.time
        && d.displayName is string && d.displayName.size() <= 100
        && d.email is string && d.email.size() <= 200
        && (d.photoURL == null || (d.photoURL is string && d.photoURL.size() <= 500));
    }

    // Gimnasios: legibles para cualquier usuario autenticado (para poder buscarlos).
    match /gyms/{gymId} {
      allow read: if signedIn();

      allow create: if signedIn()
        && validGym(request.resource.data)
        && request.resource.data.ownerUid == request.auth.uid
        && request.resource.data.createdAt == request.time;

      allow update: if signedIn()
        && resource.data.ownerUid == request.auth.uid
        && validGym(request.resource.data)
        && request.resource.data.ownerUid == resource.data.ownerUid
        && request.resource.data.createdAt == resource.data.createdAt;

      allow delete: if false;

      match /members/{uid} {
        allow read: if signedIn() && (request.auth.uid == uid || isGymOwner(gymId));

        allow create: if signedIn()
          && request.auth.uid == uid
          && exists(/databases/$(database)/documents/gyms/$(gymId))
          && validNewMember(request.resource.data, uid);

        // El dueño solo puede cambiar el estado y la fecha de vencimiento.
        allow update: if isGymOwner(gymId)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'paidUntil'])
          && request.resource.data.status in ['pending', 'active', 'rejected', 'inactive']
          && (request.resource.data.paidUntil == null || request.resource.data.paidUntil is timestamp);

        allow delete: if signedIn()
          && ((request.auth.uid == uid && resource.data.status == 'pending') || isGymOwner(gymId));
      }
    }

    // Consulta collectionGroup("members"): cada usuario solo ve sus propias membresías.
    match /{path=**}/members/{memberUid} {
      allow read: if signedIn() && resource.data.uid == request.auth.uid;
    }
  }
}
```

- [ ] **Step 6: Ejecutar y verificar que pasan**

Run: `npm run test:rules`
Expected: `Tests  35 passed (35)` (12 de gyms + 7 de alta + 6 de lectura + 10 de modificación). Si alguno falla, corregí la regla, no el test, salvo que el test contradiga el spec.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: reglas de seguridad de Firestore con tests de emulador"
```

---

### Task 7: Autenticación (Google + email/contraseña)

**Files:**
- Create: `src/features/auth/authErrors.ts`, `src/features/auth/authApi.ts`, `src/features/auth/auth-context.tsx`, `src/features/auth/LoginPage.tsx`
- Test: `src/features/auth/authErrors.test.ts`

**Interfaces:**
- Consumes: `auth` de `@/lib/firebase`; componentes shadcn.
- Produces:
  - `authErrorMessage(error: unknown): string`
  - `signInWithGoogle(): Promise<void>`, `signInWithEmail(email: string, password: string): Promise<void>`, `signUpWithEmail(name: string, email: string, password: string): Promise<void>`, `logOut(): Promise<void>`
  - `<AuthProvider>`, `useAuth(): { user: User | null; loading: boolean }`, `useRequiredUser(): User`
  - `<LoginPage />`

- [ ] **Step 1: Escribir el test que falla**

`src/features/auth/authErrors.test.ts`:
```ts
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
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `npx vitest run src/features/auth`
Expected: FAIL — `Failed to resolve import "./authErrors"`.

- [ ] **Step 3: Implementar `authErrors.ts`**

```ts
const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'El email no es válido.',
  'auth/user-not-found': 'No existe una cuenta con ese email.',
  'auth/wrong-password': 'La contraseña es incorrecta.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar.',
  'auth/cancelled-popup-request': 'Cerraste la ventana de Google antes de terminar.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permitila e intentá de nuevo.',
  'auth/network-request-failed': 'Sin conexión. Revisá tu internet e intentá de nuevo.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá un momento e intentá de nuevo.',
}

export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : ''
  return MESSAGES[code] ?? 'No pudimos completar la operación. Intentá de nuevo.'
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `npx vitest run src/features/auth`
Expected: `Tests  3 passed (3)`.

- [ ] **Step 5: Crear `authApi.ts`**

```ts
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'

export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider())
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email, password)
}

export async function signUpWithEmail(name: string, email: string, password: string): Promise<void> {
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName: name })
}

export function logOut(): Promise<void> {
  return signOut(auth)
}
```

- [ ] **Step 6: Crear `auth-context.tsx`**

```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from '@/lib/firebase'

interface AuthState {
  user: User | null
  loading: boolean
}

const AuthContext = createContext<AuthState>({ user: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true })

  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, loading: false })), [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  return useContext(AuthContext)
}

/** Para pantallas que solo se renderizan con sesión iniciada. */
export function useRequiredUser(): User {
  const { user } = useAuth()
  if (!user) throw new Error('useRequiredUser se usó sin sesión iniciada')
  return user
}
```

- [ ] **Step 7: Crear `LoginPage.tsx`**

```tsx
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="text-center">
        <img src="/logo.svg" alt="" className="mx-auto mb-3 size-16" />
        <h1 className="text-2xl font-bold">Gestión Gimnasio</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{isLogin ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Entrá con Google o con tu email.' : 'Registrate con Google o con tu email.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void run(signInWithGoogle)}>
            Continuar con Google
          </Button>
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
            <Button type="submit" disabled={busy}>
              {isLogin ? 'Ingresar' : 'Crear cuenta'}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
            <button
              type="button"
              className="font-medium text-primary underline-offset-4 hover:underline"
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
  )
}
```

- [ ] **Step 8: Verificar tipos**

Run: `npm run build`
Expected: sin errores de TypeScript (los archivos nuevos aún no están enlazados a rutas; se conectan en la Tarea 8).

- [ ] **Step 9: Commit**

```bash
git add src/features/auth
git commit -m "feat: autenticación con Google y email/contraseña"
```

---

### Task 8: Sesión, navegación y estructura de la app

**Files:**
- Create: `src/components/FullScreenLoader.tsx`, `src/components/OfflineBanner.tsx`, `src/components/AppShell.tsx`, `src/features/gyms/gymsApi.ts`, `src/features/session/SessionProvider.tsx`, `src/features/session/GymSwitcher.tsx`, `src/features/session/routing.tsx`, `src/features/gyms/OnboardingPage.tsx`
- Modify: `src/App.tsx`
- Delete: `src/App.test.tsx`
- Test: `src/components/OfflineBanner.test.tsx`

**Interfaces:**
- Consumes: `resolveHome`, `HomeTarget`, `Gym`, `MemberStatus` (Tarea 4); `useAuth`, `useRequiredUser`, `logOut` (Tarea 7); `auth`, `db`.
- Produces:
  - `gymFromSnap(snap: DocumentSnapshot<DocumentData>): Gym` (en `gymsApi.ts`)
  - `<SessionProvider>` y `useSession(): { ownedGyms: Gym[]; memberships: MembershipRef[]; gymsById: Record<string, Gym>; activeGymId: string | null; activeGym: Gym | null; setActiveGymId(id: string): void; home: HomeTarget }`
  - `<AppShell />` (layout con `<Outlet />`), `<RequireAuth />`, `<RequireKind kind="owner" | "member" />`, `<HomeRedirect />`
  - Rutas: `/login`, `/`, `/empezar`. Las demás se agregan en las Tareas 9 y 10.

- [ ] **Step 1: Crear `FullScreenLoader.tsx` y `OfflineBanner.tsx`**

`src/components/FullScreenLoader.tsx`:
```tsx
export function FullScreenLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-muted-foreground">
      Cargando…
    </div>
  )
}
```

`src/components/OfflineBanner.tsx`:
```tsx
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
    <div role="status" className="bg-amber-100 px-3 py-2 text-center text-sm text-amber-900">
      Sin conexión: los cambios se guardarán cuando vuelva internet.
    </div>
  )
}
```

- [ ] **Step 2: Escribir el test del banner y eliminar el test del andamiaje**

`src/components/OfflineBanner.test.tsx`:
```tsx
import { act, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { OfflineBanner } from './OfflineBanner'

describe('OfflineBanner', () => {
  test('aparece al perder la conexión y desaparece al recuperarla', () => {
    render(<OfflineBanner />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => {
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión')

    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
```

Run: `git rm -f src/App.test.tsx` (el `App` deja de tener un título fijo).
Run: `npx vitest run src/components`
Expected: `Tests  1 passed (1)`.

- [ ] **Step 3: Crear `gymsApi.ts` con `gymFromSnap`**

(La Tarea 9 agrega más funciones a este archivo.)
```ts
import type { DocumentData, DocumentSnapshot } from 'firebase/firestore'
import type { Gym } from '@/lib/types'

export function gymFromSnap(snap: DocumentSnapshot<DocumentData>): Gym {
  const data = snap.data()!
  return {
    id: snap.id,
    name: data.name,
    ownerUid: data.ownerUid,
    monthlyFee: data.monthlyFee,
    currency: data.currency,
    reminderDays: data.reminderDays,
  }
}
```

- [ ] **Step 4: Crear `SessionProvider.tsx`**

```tsx
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { collection, collectionGroup, doc, onSnapshot, query, where } from 'firebase/firestore'
import { FullScreenLoader } from '@/components/FullScreenLoader'
import { db } from '@/lib/firebase'
import { resolveHome, type HomeTarget, type MembershipRef } from '@/lib/home'
import type { Gym, MemberStatus } from '@/lib/types'
import { useRequiredUser } from '@/features/auth/auth-context'
import { gymFromSnap } from '@/features/gyms/gymsApi'

interface SessionState {
  ownedGyms: Gym[]
  memberships: MembershipRef[]
  gymsById: Record<string, Gym>
  activeGymId: string | null
  activeGym: Gym | null
  setActiveGymId: (gymId: string) => void
  home: HomeTarget
}

const SessionContext = createContext<SessionState | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const user = useRequiredUser()
  const storageKey = `activeGymId:${user.uid}`

  const [ownedGyms, setOwnedGyms] = useState<Gym[] | null>(null)
  const [memberships, setMemberships] = useState<MembershipRef[] | null>(null)
  const [memberGyms, setMemberGyms] = useState<Record<string, Gym>>({})
  const [preferredGymId, setPreferredGymId] = useState<string | null>(() => localStorage.getItem(storageKey))

  // Gimnasios de los que el usuario es dueño.
  useEffect(() => {
    return onSnapshot(
      query(collection(db, 'gyms'), where('ownerUid', '==', user.uid)),
      (snap) => setOwnedGyms(snap.docs.map(gymFromSnap)),
      (error) => {
        console.error(error)
        setOwnedGyms([])
      },
    )
  }, [user.uid])

  // Membresías del usuario en cualquier gimnasio.
  useEffect(() => {
    return onSnapshot(
      query(collectionGroup(db, 'members'), where('uid', '==', user.uid)),
      (snap) =>
        setMemberships(
          snap.docs.map((d) => ({ gymId: d.ref.parent.parent!.id, status: d.data().status as MemberStatus })),
        ),
      (error) => {
        console.error(error)
        setMemberships([])
      },
    )
  }, [user.uid])

  // Datos de los gimnasios en los que el usuario tiene membresía (para mostrar el nombre).
  const memberGymKey = (memberships ?? [])
    .map((m) => m.gymId)
    .sort()
    .join(',')
  useEffect(() => {
    const ids = memberGymKey ? memberGymKey.split(',') : []
    const unsubscribes = ids.map((id) =>
      onSnapshot(doc(db, 'gyms', id), (snap) =>
        setMemberGyms((prev) => {
          const next = { ...prev }
          if (snap.exists()) next[id] = gymFromSnap(snap)
          else delete next[id]
          return next
        }),
      ),
    )
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [memberGymKey])

  const value = useMemo<SessionState | null>(() => {
    if (ownedGyms === null || memberships === null) return null
    const gymsById: Record<string, Gym> = { ...memberGyms }
    for (const gym of ownedGyms) gymsById[gym.id] = gym
    const home = resolveHome({ ownedGymIds: ownedGyms.map((g) => g.id), memberships, preferredGymId })
    const activeGymId = home.kind === 'onboarding' ? null : home.gymId
    return {
      ownedGyms,
      memberships,
      gymsById,
      activeGymId,
      activeGym: activeGymId ? (gymsById[activeGymId] ?? null) : null,
      setActiveGymId: (gymId: string) => {
        localStorage.setItem(storageKey, gymId)
        setPreferredGymId(gymId)
      },
      home,
    }
  }, [ownedGyms, memberships, memberGyms, preferredGymId, storageKey])

  if (!value) return <FullScreenLoader />
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionState {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession se usó fuera de SessionProvider')
  return value
}
```

- [ ] **Step 5: Crear `GymSwitcher.tsx` y `routing.tsx`**

`src/features/session/GymSwitcher.tsx`:
```tsx
import { Link, useNavigate } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useSession } from './SessionProvider'

export function GymSwitcher() {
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
    <div className="flex min-w-0 items-center gap-2">
      {options.length > 0 ? (
        <select
          aria-label="Gimnasio activo"
          className="h-11 min-w-0 rounded-lg border border-input bg-background px-2 text-base"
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
      ) : (
        <span className="font-semibold">Gestión Gimnasio</span>
      )}
      <Link
        to="/empezar"
        aria-label="Agregar otro gimnasio"
        className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'size-11')}
      >
        +
      </Link>
    </div>
  )
}
```

`src/features/session/routing.tsx`:
```tsx
import { Navigate, Outlet } from 'react-router-dom'
import { FullScreenLoader } from '@/components/FullScreenLoader'
import { AppShell } from '@/components/AppShell'
import { useAuth } from '@/features/auth/auth-context'
import type { HomeTarget } from '@/lib/home'
import { SessionProvider, useSession } from './SessionProvider'

export function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace />
  return (
    <SessionProvider>
      <AppShell />
    </SessionProvider>
  )
}

export function RequireKind({ kind }: { kind: 'owner' | 'member' }) {
  const { home } = useSession()
  if (home.kind !== kind) return <Navigate to="/" replace />
  return <Outlet />
}

const LANDING: Record<HomeTarget['kind'], string> = {
  onboarding: '/empezar',
  owner: '/admin',
  member: '/alumno',
  pending: '/estado',
  blocked: '/estado',
}

export function HomeRedirect() {
  const { home } = useSession()
  return <Navigate to={LANDING[home.kind]} replace />
}
```

- [ ] **Step 6: Crear `AppShell.tsx` y `OnboardingPage.tsx`**

`src/components/AppShell.tsx`:
```tsx
import { Outlet } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { logOut } from '@/features/auth/authApi'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { OfflineBanner } from './OfflineBanner'

export function AppShell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <OfflineBanner />
      <header className="flex items-center justify-between gap-2 border-b p-3">
        <GymSwitcher />
        <Button variant="ghost" onClick={() => void logOut()}>
          Salir
        </Button>
      </header>
      <main className="flex-1 p-4">
        <Outlet />
      </main>
    </div>
  )
}
```

`src/features/gyms/OnboardingPage.tsx`:
```tsx
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function OnboardingPage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">¿Cómo querés usar la app?</h1>
      <Link to="/crear-gimnasio" className={cn(buttonVariants({ size: 'lg' }), 'h-14')}>
        Crear mi gimnasio
      </Link>
      <Link to="/unirme" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-14')}>
        Unirme a un gimnasio
      </Link>
      <p className="text-sm text-muted-foreground">
        Si sos dueño o entrenador, creá tu gimnasio. Si sos alumno, buscá el tuyo y pedí unirte: el dueño tiene que
        aceptarte.
      </p>
    </div>
  )
}
```

- [ ] **Step 7: Reemplazar `src/App.tsx`**

```tsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/auth-context'
import { LoginPage } from '@/features/auth/LoginPage'
import { OnboardingPage } from '@/features/gyms/OnboardingPage'
import { HomeRedirect, RequireAuth } from '@/features/session/routing'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route index element={<HomeRedirect />} />
            <Route path="empezar" element={<OnboardingPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
```

- [ ] **Step 8: Verificar tests, build y arranque manual**

Run: `npm test` → Expected: todos los tests pasan.
Run: `npm run build` → Expected: sin errores.
Manual: en dos terminales corré `npm run emulators` y `npm run dev:emu`; abrí http://localhost:5173, tocá **Registrate**, creá una cuenta con email y contraseña (6+ caracteres) y verificá que llegás a **"¿Cómo querés usar la app?"** con los dos botones.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: sesión, navegación, selector de gimnasio y banner offline"
```

---

### Task 9: Crear gimnasio, buscar y pedir unirse

**Files:**
- Create: `src/features/members/statusLabels.ts`, `src/features/members/membersApi.ts`, `src/features/gyms/GymFormView.tsx`, `src/features/gyms/CreateGymPage.tsx`, `src/features/gyms/JoinGymPage.tsx`, `src/features/members/StatusPage.tsx`
- Modify: `src/features/gyms/gymsApi.ts`, `src/App.tsx`

**Interfaces:**
- Consumes: `parseGymForm`, `GymFormInput`, `GymFormValue`, `GymFormErrors`, `filterGyms` (Tarea 5); `useSession`, `useRequiredUser`; `db`.
- Produces:
  - `createGym(ownerUid: string, value: GymFormValue): Promise<string>` (devuelve el id), `updateGym(gymId: string, value: GymFormValue): Promise<void>`, `listGyms(): Promise<Gym[]>`
  - `profileFromUser(user: User): { uid: string; displayName: string; email: string; photoURL: string | null }`, `requestToJoin(gymId: string, profile): Promise<void>`, `cancelRequest(gymId: string, uid: string): Promise<void>`
  - `MEMBER_STATUS_LABEL: Record<MemberStatus, string>`
  - `<GymForm initial submitLabel onSubmit />`, `<CreateGymPage />`, `<JoinGymPage />`, `<StatusPage />`
  - Rutas `/crear-gimnasio`, `/unirme`, `/estado`.

- [ ] **Step 1: Ampliar `gymsApi.ts`**

Reemplazá el contenido por:
```ts
import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Gym } from '@/lib/types'
import type { GymFormValue } from './gymForm'

export function gymFromSnap(snap: DocumentSnapshot<DocumentData>): Gym {
  const data = snap.data()!
  return {
    id: snap.id,
    name: data.name,
    ownerUid: data.ownerUid,
    monthlyFee: data.monthlyFee,
    currency: data.currency,
    reminderDays: data.reminderDays,
  }
}

export async function createGym(ownerUid: string, value: GymFormValue): Promise<string> {
  const ref = await addDoc(collection(db, 'gyms'), {
    name: value.name,
    ownerUid,
    monthlyFee: value.monthlyFee,
    currency: 'ARS',
    reminderDays: value.reminderDays,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateGym(gymId: string, value: GymFormValue): Promise<void> {
  await updateDoc(doc(db, 'gyms', gymId), {
    name: value.name,
    monthlyFee: value.monthlyFee,
    reminderDays: value.reminderDays,
  })
}

export async function listGyms(): Promise<Gym[]> {
  const snap = await getDocs(query(collection(db, 'gyms'), orderBy('name')))
  return snap.docs.map(gymFromSnap)
}
```

- [ ] **Step 2: Crear `statusLabels.ts` y `membersApi.ts`**

`src/features/members/statusLabels.ts`:
```ts
import type { MemberStatus } from '@/lib/types'

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  pending: 'Pendiente',
  active: 'Activo',
  rejected: 'Rechazado',
  inactive: 'Inactivo',
}
```

`src/features/members/membersApi.ts`:
```ts
import type { User } from 'firebase/auth'
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

export interface MemberProfile {
  uid: string
  displayName: string
  email: string
  photoURL: string | null
}

export function profileFromUser(user: User): MemberProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Sin nombre',
    email: user.email ?? '',
    photoURL: user.photoURL ?? null,
  }
}

export async function requestToJoin(gymId: string, profile: MemberProfile): Promise<void> {
  await setDoc(doc(db, 'gyms', gymId, 'members', profile.uid), {
    uid: profile.uid,
    status: 'pending',
    displayName: profile.displayName,
    email: profile.email,
    photoURL: profile.photoURL,
    joinedAt: serverTimestamp(),
    paidUntil: null,
  })
}

export async function cancelRequest(gymId: string, uid: string): Promise<void> {
  await deleteDoc(doc(db, 'gyms', gymId, 'members', uid))
}
```

- [ ] **Step 3: Crear `GymFormView.tsx`**

```tsx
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
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="gym-name">Nombre del gimnasio</Label>
        <Input id="gym-name" value={values.name} onChange={set('name')} aria-invalid={!!errors.name} />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="gym-fee">Cuota mensual (ARS)</Label>
        <Input
          id="gym-fee"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={values.monthlyFee}
          onChange={set('monthlyFee')}
          aria-invalid={!!errors.monthlyFee}
        />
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
      <Button type="submit" disabled={busy}>
        {submitLabel}
      </Button>
    </form>
  )
}
```

- [ ] **Step 4: Crear `CreateGymPage.tsx`**

```tsx
import { useNavigate } from 'react-router-dom'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { createGym } from './gymsApi'

export function CreateGymPage() {
  const user = useRequiredUser()
  const { setActiveGymId } = useSession()
  const navigate = useNavigate()

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Creá tu gimnasio</h1>
      <GymForm
        initial={{ name: '', monthlyFee: '', reminderDays: '7' }}
        submitLabel="Crear gimnasio"
        onSubmit={async (value) => {
          const gymId = await createGym(user.uid, value)
          setActiveGymId(gymId)
          navigate('/')
        }}
      />
    </div>
  )
}
```

- [ ] **Step 5: Crear `JoinGymPage.tsx`**

```tsx
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useRequiredUser } from '@/features/auth/auth-context'
import { MEMBER_STATUS_LABEL } from '@/features/members/statusLabels'
import { profileFromUser, requestToJoin } from '@/features/members/membersApi'
import { useSession } from '@/features/session/SessionProvider'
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
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Unirme a un gimnasio</h1>
      <div className="grid gap-2">
        <Label htmlFor="search">Buscar gimnasio</Label>
        <Input id="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Nombre del gimnasio" />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {gyms === null && <p className="text-muted-foreground">Cargando gimnasios…</p>}
      {gyms !== null && visible.length === 0 && <p className="text-muted-foreground">No encontramos gimnasios.</p>}
      <ul className="grid gap-3">
        {visible.map((gym) => {
          const existing = memberships.find((m) => m.gymId === gym.id)
          return (
            <li key={gym.id}>
              <Card>
                <CardContent className="flex items-center justify-between gap-3">
                  <span className="font-medium">{gym.name}</span>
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
  )
}
```

- [ ] **Step 6: Crear `StatusPage.tsx`**

```tsx
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { cancelRequest } from './membersApi'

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

  let title = 'Esperando aprobación'
  let description = `Tu solicitud para unirte a ${gymName} está pendiente. Cuando el dueño la acepte vas a poder entrar.`
  if (home.kind === 'blocked' && home.status === 'rejected') {
    title = 'Solicitud rechazada'
    description = `${gymName} no aceptó tu solicitud.`
  } else if (home.kind === 'blocked') {
    title = 'Membresía inactiva'
    description = `Tu membresía en ${gymName} está inactiva. Hablá con el gimnasio para reactivarla.`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {home.kind === 'pending' && (
          <Button variant="outline" onClick={() => void cancel()}>
            Cancelar solicitud
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 7: Agregar las rutas en `App.tsx`**

Importá `CreateGymPage`, `JoinGymPage` y `StatusPage`, y dentro de `<Route element={<RequireAuth />}>` agregá:
```tsx
            <Route path="crear-gimnasio" element={<CreateGymPage />} />
            <Route path="unirme" element={<JoinGymPage />} />
            <Route path="estado" element={<StatusPage />} />
```
Imports a agregar:
```tsx
import { CreateGymPage } from '@/features/gyms/CreateGymPage'
import { JoinGymPage } from '@/features/gyms/JoinGymPage'
import { StatusPage } from '@/features/members/StatusPage'
```

- [ ] **Step 8: Verificar**

Run: `npm test && npm run build`
Expected: tests y build en verde.
No hagas todavía la prueba manual completa: al crear un gimnasio la app redirige a `/admin`, que se conecta recién en la Tarea 10, y hasta entonces esa pestaña entra en un bucle de redirección. La prueba manual de este flujo está en el Step 8 de la Tarea 10.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: crear gimnasio, buscar y solicitar ingreso"
```

---

### Task 10: Panel del dueño (solicitudes, alumnos, configuración) e inicio del alumno

**Files:**
- Create: `src/features/members/useGymMembers.ts`, `src/features/members/OwnerNav.tsx`, `src/features/members/AdminHomePage.tsx`, `src/features/members/RequestsPage.tsx`, `src/features/members/MembersPage.tsx`, `src/features/gyms/GymSettingsPage.tsx`, `src/features/members/MemberHomePage.tsx`
- Modify: `src/features/members/membersApi.ts`, `src/components/AppShell.tsx`, `src/App.tsx`

**Interfaces:**
- Consumes: `Member`, `MemberStatus`; `useSession`; `updateGym`; `GymForm`; `MEMBER_STATUS_LABEL`.
- Produces:
  - `memberFromSnap(snap: QueryDocumentSnapshot<DocumentData>): Member`, `setMemberStatus(gymId: string, uid: string, status: MemberStatus): Promise<void>`
  - `useGymMembers(gymId: string | null): { members: Member[]; loading: boolean; error: string | null }` (ordenado por nombre)
  - Rutas: `/admin`, `/admin/solicitudes`, `/admin/alumnos`, `/admin/configuracion` (solo dueño) y `/alumno` (solo alumno activo).

- [ ] **Step 1: Ampliar `membersApi.ts`**

Reemplazá las líneas de import del inicio por:
```ts
import type { User } from 'firebase/auth'
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Member, MemberStatus } from '@/lib/types'
```
Y agregá al final del archivo:
```ts
export function memberFromSnap(snap: QueryDocumentSnapshot<DocumentData>): Member {
  const data = snap.data({ serverTimestamps: 'estimate' })
  return {
    uid: snap.id,
    status: data.status,
    displayName: data.displayName,
    email: data.email,
    photoURL: data.photoURL ?? null,
    joinedAt: data.joinedAt?.toDate() ?? null,
    paidUntil: data.paidUntil?.toDate() ?? null,
  }
}

export async function setMemberStatus(gymId: string, uid: string, status: MemberStatus): Promise<void> {
  await updateDoc(doc(db, 'gyms', gymId, 'members', uid), { status })
}
```

- [ ] **Step 2: Crear `useGymMembers.ts`**

```ts
import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Member } from '@/lib/types'
import { memberFromSnap } from './membersApi'

interface State {
  members: Member[]
  loading: boolean
  error: string | null
}

export function useGymMembers(gymId: string | null): State {
  const [state, setState] = useState<State>({ members: [], loading: true, error: null })

  useEffect(() => {
    if (!gymId) {
      setState({ members: [], loading: false, error: null })
      return
    }
    setState((prev) => ({ ...prev, loading: true }))
    return onSnapshot(
      collection(db, 'gyms', gymId, 'members'),
      (snap) => {
        const members = snap.docs
          .map(memberFromSnap)
          .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'))
        setState({ members, loading: false, error: null })
      },
      (error) => {
        console.error(error)
        setState({ members: [], loading: false, error: 'No pudimos cargar los alumnos.' })
      },
    )
  }, [gymId])

  return state
}
```

- [ ] **Step 3: Crear `OwnerNav.tsx` y conectarlo al `AppShell`**

`src/features/members/OwnerNav.tsx`:
```tsx
import { NavLink } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useSession } from '@/features/session/SessionProvider'
import { useGymMembers } from './useGymMembers'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-sm',
    isActive ? 'font-semibold text-primary' : 'text-muted-foreground',
  )

export function OwnerNav() {
  const { home, activeGymId } = useSession()
  const { members } = useGymMembers(home.kind === 'owner' ? activeGymId : null)
  const pendingCount = members.filter((m) => m.status === 'pending').length

  if (home.kind !== 'owner') return null
  return (
    <nav aria-label="Panel del dueño" className="sticky bottom-0 flex border-t bg-background">
      <NavLink to="/admin" end className={linkClass}>
        Panel
      </NavLink>
      <NavLink to="/admin/solicitudes" className={linkClass}>
        <span className="flex items-center gap-1">
          Solicitudes
          {pendingCount > 0 && <Badge>{pendingCount}</Badge>}
        </span>
      </NavLink>
      <NavLink to="/admin/alumnos" className={linkClass}>
        Alumnos
      </NavLink>
      <NavLink to="/admin/configuracion" className={linkClass}>
        Ajustes
      </NavLink>
    </nav>
  )
}
```

En `src/components/AppShell.tsx` importá `OwnerNav` (`import { OwnerNav } from '@/features/members/OwnerNav'`) y agregalo justo después de `</main>`:
```tsx
      <OwnerNav />
```

- [ ] **Step 4: Crear `RequestsPage.tsx`**

```tsx
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Solicitudes</h1>
      {(error || actionError) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? actionError}</AlertDescription>
        </Alert>
      )}
      {loading && <p className="text-muted-foreground">Cargando…</p>}
      {!loading && !error && pending.length === 0 && (
        <p className="text-muted-foreground">No hay solicitudes pendientes.</p>
      )}
      <ul className="grid gap-3">
        {pending.map((member) => (
          <li key={member.uid}>
            <Card>
              <CardContent className="grid gap-3">
                <div>
                  <p className="font-medium">{member.displayName}</p>
                  <p className="text-sm text-muted-foreground">{member.email}</p>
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
  )
}
```

- [ ] **Step 5: Crear `MembersPage.tsx`**

```tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Alumnos</h1>
      {(error || actionError) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? actionError}</AlertDescription>
        </Alert>
      )}
      {loading && <p className="text-muted-foreground">Cargando…</p>}
      {!loading && !error && students.length === 0 && (
        <p className="text-muted-foreground">
          Todavía no tenés alumnos. Aceptá solicitudes desde{' '}
          <Link to="/admin/solicitudes" className="text-primary underline">
            Solicitudes
          </Link>
          .
        </p>
      )}
      <ul className="grid gap-3">
        {students.map((member) => (
          <li key={member.uid}>
            <Card>
              <CardContent className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{member.displayName}</p>
                  <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                  <Badge variant={member.status === 'active' ? 'default' : 'secondary'} className="mt-1">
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
  )
}
```

- [ ] **Step 6: Crear `AdminHomePage.tsx`, `GymSettingsPage.tsx` y `MemberHomePage.tsx`**

`src/features/members/AdminHomePage.tsx` (Plan 2 lo reemplaza por el panel de cuotas):
```tsx
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from '@/features/session/SessionProvider'
import { useGymMembers } from './useGymMembers'

export function AdminHomePage() {
  const { activeGym, activeGymId } = useSession()
  const { members } = useGymMembers(activeGymId)
  const pending = members.filter((m) => m.status === 'pending').length
  const active = members.filter((m) => m.status === 'active').length

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">{activeGym?.name}</h1>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/admin/solicitudes">
          <Card>
            <CardContent>
              <p className="text-3xl font-bold">{pending}</p>
              <p className="text-sm text-muted-foreground">Solicitudes pendientes</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/admin/alumnos">
          <Card>
            <CardContent>
              <p className="text-3xl font-bold">{active}</p>
              <p className="text-sm text-muted-foreground">Alumnos activos</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
```

`src/features/gyms/GymSettingsPage.tsx`:
```tsx
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useSession } from '@/features/session/SessionProvider'
import { GymForm } from './GymFormView'
import { updateGym } from './gymsApi'

export function GymSettingsPage() {
  const { activeGym } = useSession()
  const [saved, setSaved] = useState(false)

  if (!activeGym) return null
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Ajustes del gimnasio</h1>
      {saved && (
        <Alert>
          <AlertDescription>Cambios guardados.</AlertDescription>
        </Alert>
      )}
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
    </div>
  )
}
```

`src/features/members/MemberHomePage.tsx` (Plan 3 lo reemplaza por la rutina del día):
```tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequiredUser } from '@/features/auth/auth-context'
import { useSession } from '@/features/session/SessionProvider'
import { profileFromUser } from './membersApi'

export function MemberHomePage() {
  const user = useRequiredUser()
  const { activeGym } = useSession()

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Hola, {profileFromUser(user).displayName}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{activeGym?.name}</CardTitle>
          <CardDescription>Ya sos parte del gimnasio.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Muy pronto vas a ver acá tu rutina y el estado de tu cuota.
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 7: Registrar las rutas en `App.tsx`**

Importá:
```tsx
import { GymSettingsPage } from '@/features/gyms/GymSettingsPage'
import { AdminHomePage } from '@/features/members/AdminHomePage'
import { MemberHomePage } from '@/features/members/MemberHomePage'
import { MembersPage } from '@/features/members/MembersPage'
import { RequestsPage } from '@/features/members/RequestsPage'
```
Cambiá el import de routing a `import { HomeRedirect, RequireAuth, RequireKind } from '@/features/session/routing'` y dentro de `<Route element={<RequireAuth />}>` agregá:
```tsx
            <Route path="admin" element={<RequireKind kind="owner" />}>
              <Route index element={<AdminHomePage />} />
              <Route path="solicitudes" element={<RequestsPage />} />
              <Route path="alumnos" element={<MembersPage />} />
              <Route path="configuracion" element={<GymSettingsPage />} />
            </Route>
            <Route path="alumno" element={<RequireKind kind="member" />}>
              <Route index element={<MemberHomePage />} />
            </Route>
```

- [ ] **Step 8: Verificar**

Run: `npm test && npm run build`
Expected: todo en verde.
Manual (emuladores): repetí el flujo de la Tarea 9, ahora con el dueño en `/admin` → **Solicitudes** → ves la solicitud → **Aceptar**; la ventana del alumno pasa sola a **"Hola, …"**. En **Ajustes** cambiá la cuota y guardá: aparece "Cambios guardados.".

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: panel del dueño con solicitudes, alumnos y ajustes; inicio del alumno"
```

---

### Task 11: Prueba extremo a extremo con Playwright

**Files:**
- Create: `playwright.config.ts`, `e2e/join-flow.spec.ts`
- Modify: `package.json` (script `test:e2e`)

**Interfaces:**
- Consumes: la app completa corriendo en modo `emulator` + emuladores de Auth y Firestore.
- Produces: `npm run test:e2e`.

- [ ] **Step 1: Instalar Playwright y el navegador**

Run:
```bash
npm install -D @playwright/test
npx playwright install chromium
```
Expected: descarga Chromium sin errores.

- [ ] **Step 2: Crear `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx firebase emulators:start --only auth,firestore --project demo-gimnasio',
      url: 'http://127.0.0.1:8085',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npx vite --mode emulator --host 127.0.0.1 --port 5174',
      url: 'http://127.0.0.1:5174',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
```

En `package.json`, dentro de `"scripts"`, agregá:
```json
    "test:e2e": "playwright test",
```

- [ ] **Step 3: Escribir el test**

`e2e/join-flow.spec.ts`:
```ts
import { expect, test, type Browser, type Page } from '@playwright/test'

async function clearEmulators() {
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-gimnasio/databases/(default)/documents', {
    method: 'DELETE',
  })
  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-gimnasio/accounts', { method: 'DELETE' })
}

async function newPage(browser: Browser, baseURL: string): Promise<Page> {
  const context = await browser.newContext({ baseURL })
  return context.newPage()
}

async function signUp(page: Page, name: string, email: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrate' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('secret123')
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click()
}

async function createGym(owner: Page) {
  await owner.getByRole('link', { name: 'Crear mi gimnasio' }).click()
  await owner.getByLabel('Nombre del gimnasio').fill('Gym Test')
  await owner.getByLabel('Cuota mensual').fill('20000')
  await owner.getByRole('button', { name: 'Crear gimnasio' }).click()
  await expect(owner.getByRole('heading', { name: 'Gym Test' })).toBeVisible()
}

async function requestToJoin(student: Page) {
  await student.getByRole('link', { name: 'Unirme a un gimnasio' }).click()
  await student.getByLabel('Buscar gimnasio').fill('gym')
  await student.getByRole('button', { name: 'Pedir unirme' }).click()
  await expect(student.getByText('Esperando aprobación')).toBeVisible()
}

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

- [ ] **Step 4: Ejecutar**

Asegurate de no tener otros emuladores corriendo (puertos 8085 y 9099 libres).
Run: `npm run test:e2e`
Expected: `2 passed`. Si falla, abrí el trace con `npx playwright show-trace test-results/<carpeta>/trace.zip` y corregí la causa (selector, texto o regla), no relajes la aserción.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "test: flujo extremo a extremo de solicitud y aprobación"
```

---

### Task 12: Documentación, ajuste del spec y publicación

**Files:**
- Create: `README.md`
- Modify: `docs/superpowers/specs/2026-10-29-gestion-gimnasio-design.md`

- [ ] **Step 1: Crear `README.md`**

````markdown
# Gestión Gimnasio

PWA para gestionar gimnasios: cuotas, rutinas y seguimiento semanal de alumnos. React + Vite + Firebase.

## Requisitos
- Node 20+ y npm
- Java 21+ (solo para el emulador de Firestore)
- Un proyecto Firebase (plan Spark) con Authentication (Google y email/contraseña) y Firestore

## Puesta en marcha
```bash
npm install
cp .env.example .env.local   # completá con los datos de tu app web de Firebase
npm run dev
```

## Desarrollo con emuladores (sin tocar datos reales)
```bash
npm run emulators   # terminal 1
npm run dev:emu     # terminal 2
```

## Pruebas
| Comando | Qué prueba |
|---|---|
| `npm test` | Lógica pura y componentes (Vitest) |
| `npm run test:rules` | Reglas de seguridad de Firestore (emulador) |
| `npm run test:e2e` | Flujos completos (Playwright + emuladores) |

`test:rules` y `test:e2e` usan los mismos puertos: no los corras a la vez.

## Diseño y planes
Ver `docs/superpowers/specs/` y `docs/superpowers/plans/`.
````

- [ ] **Step 2: Ajustar el spec a lo implementado**

En `docs/superpowers/specs/2026-10-29-gestion-gimnasio-design.md`:

1. En la sección 4, reemplazá el bloque de código del modelo por:
```
gyms/{gymId}                     nombre, ownerUid, cuotaMensual, moneda, diasAvisoVencimiento, createdAt
  members/{uid}                  uid, estado: pendiente | activo | rechazado | inactivo,
                                 nombre, email, foto (copia del perfil al pedir ingreso),
                                 fechaAlta, pagadoHasta (fecha o null)
    payments/{id}                monto, fechaPago, periodoDesde, periodoHasta
    routines/{id}                nombre, días → ejercicios (series, reps, pesoObjetivo)
    workoutLogs/{id}             fecha, ejercicios → series reales (reps, peso), editadoPor
```
y agregá debajo: `La colección users/{uid} se crea cuando una feature la necesite; la versión 1 usa la copia del perfil guardada en members.`
2. En la sección 5, reemplazá la primera viñeta por: `Cualquier usuario autenticado puede leer los gimnasios (nombre, cuota y datos de configuración) para poder buscarlos.`

- [ ] **Step 3: Verificación final completa**

Run (en este orden, uno por vez):
```bash
npm test
npm run test:rules
npm run test:e2e
npm run build
```
Expected: los cuatro terminan en verde.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "docs: README y ajuste del spec al modelo implementado"
```

- [ ] **Step 5: Publicar reglas e índices en el proyecto real (lo ejecutás vos)**

Run: `npx firebase deploy --only firestore:rules,firestore:indexes`
Expected: `Deploy complete!`. El índice `collection group` puede tardar unos minutos en pasar a "Habilitado" en la consola (Firestore → Índices).

- [ ] **Step 6: Prueba de humo contra el proyecto real (la hacés vos)**

Run: `npm run dev` y abrí http://localhost:5173. Probá: registro con Google, creación de un gimnasio y, desde otra cuenta, el pedido de ingreso. Si el login con Google falla con `auth/unauthorized-domain`, agregá `localhost` en Authentication → Configuración → Dominios autorizados.

- [ ] **Step 7: Subir a GitHub**

Run: `git push`
Expected: la rama `main` se actualiza en https://github.com/MartinMoyano1/gestion-gimnasio.

---

## Notas para los Planes 2 y 3

- **Login con Google en el celular:** este plan usa `signInWithPopup`. En PWAs instaladas (sobre todo iOS) los popups pueden fallar; el login con email/contraseña funciona siempre. Verificalo en un celular real durante el despliegue del Plan 3 y, si hace falta, pasá a `signInWithRedirect` sirviendo `authDomain` desde el dominio propio de Hosting.
- **Plan 2** reemplaza `AdminHomePage` por el panel de cuotas (al día / por vencer / vencidos), agrega `payments/` con sus reglas y tests, y la función pura de estado de cuota en `src/lib/`.
- **Plan 3** agrega rutinas, `workoutLogs`, gráficos con Recharts, el reemplazo de `MemberHomePage`, el pase de diseño de UI (skills `frontend-design` / `ui-ux-pro-max`) y el despliegue a Firebase Hosting.
