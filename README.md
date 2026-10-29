# Gestión Gimnasio

PWA para gestionar gimnasios: cuotas, rutinas y seguimiento semanal de alumnos. React + Vite + Firebase.

## Requisitos
- Node 20+ y npm
- Java 21+ (solo para el emulador de Firestore)
- Un proyecto Firebase (plan Spark) con Authentication (Google y email/contraseña) y Firestore
- Para las pruebas E2E, la primera vez: `npx playwright install chromium`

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

Los emuladores usan estos puertos: Firestore 8085 y Auth 9099. Están configurados en `firebase.json`, `src/lib/firebase.ts`, `tests/rules/*.test.ts` y `playwright.config.ts`; si hace falta cambiar un puerto, cambialo en todos esos archivos a la vez.

## Pruebas
| Comando | Qué prueba |
|---|---|
| `npm test` | Lógica pura y componentes (Vitest) |
| `npm run test:rules` | Reglas de seguridad de Firestore (emulador) |
| `npm run test:e2e` | Flujos completos (Playwright + emuladores) |

`test:rules` y `test:e2e` usan los mismos puertos: no los corras a la vez. Además, `test:e2e` reutiliza (y borra los datos de) los emuladores que ya estén corriendo en esos puertos.

## Diseño y planes
Ver `docs/superpowers/specs/` y `docs/superpowers/plans/`.
