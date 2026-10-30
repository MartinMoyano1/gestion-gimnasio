# Gestión Gimnasio

PWA para gestionar gimnasios: cuotas, rutinas y seguimiento semanal de alumnos. React + Vite + Firebase.

## Requisitos
- Node 22+ y npm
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

Los emuladores usan estos puertos: Firestore 8085 y Auth 9099. Están configurados en `firebase.json`, `src/lib/firebase.ts`, `tests/rules/*.test.ts`, `e2e/join-flow.spec.ts` y `playwright.config.ts`; si hace falta cambiar un puerto, cambialo en todos esos archivos a la vez. `npm run dev` sirve en el puerto 5173 y los tests E2E en el 5174.

## Pruebas
| Comando | Qué prueba |
|---|---|
| `npm test` | Lógica pura y componentes (Vitest) |
| `npm run test:rules` | Reglas de seguridad de Firestore (emulador) |
| `npm run test:e2e` | Flujos completos (Playwright + emuladores) |
| `npm run capture:ui` | Captura cada pantalla en tamaño celu y compu en `.superpowers/ui-shots/` (no se sube al repositorio) para revisar el diseño |

`test:rules` y `test:e2e` usan los mismos puertos: no los corras a la vez. Además, `test:e2e` reutiliza (y borra los datos de) los emuladores que ya estén corriendo en esos puertos.

## Primer despliegue en tu proyecto de Firebase
1. `npx firebase login`
2. `npx firebase use --add` o verificá que `.firebaserc` apunte a tu proyecto.
3. `npx firebase deploy --only firestore:rules,firestore:indexes`
4. Esperá a que el índice de grupo de colección `members.uid` figure como "Habilitado" en la consola de Firebase (Firestore → Índices). Sin ese índice la consulta de membresías falla en producción y los alumnos no ven sus gimnasios (el emulador no exige índices, por eso los tests no lo detectan).
5. En Authentication → Configuración → Dominios autorizados agregá `localhost` y, más adelante, el dominio de Hosting; si no, el login con Google falla con `auth/unauthorized-domain`.

## Diseño y planes
Ver `docs/superpowers/specs/` y `docs/superpowers/plans/`.
El diseño visual (paleta, tipografía, navegación y pantallas) está en `docs/superpowers/specs/2026-10-29-rediseno-ui-design.md`.
