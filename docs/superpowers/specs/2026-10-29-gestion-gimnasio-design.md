# Gestión Gimnasio — Diseño

Fecha: 2026-10-29
Estado: diseño aprobado por secciones, pendiente de revisión del documento completo.

## 1. Objetivo

PWA para gestionar gimnasios. Plataforma multi-gimnasio: cada dueño/entrenador crea su gimnasio, los alumnos lo buscan y piden unirse (quedan en lista de espera hasta que el dueño los acepta). El dueño controla cuotas y pagos y hace seguimiento semanal de la rutina y de los pesos/repeticiones de cada alumno, con gráficos.

## 2. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Alcance | Varios gimnasios, datos aislados por gimnasio |
| Pagos | Registro manual por el dueño (sin pagos online en v1) |
| Seguimiento | El alumno carga peso/reps desde el celu; el entrenador puede corregir y editar la rutina |
| Login | Google + email/contraseña (Firebase Authentication) |
| Stack | React + Vite + TypeScript, `vite-plugin-pwa`, Tailwind + shadcn/ui, Recharts |
| Backend | Firebase plan Spark: Auth, Firestore, Hosting. Sin Cloud Functions ni backend propio |
| Idioma / región | Español, formato de fecha y moneda argentinos |

## 3. Roles

No hay rol global. El rol sale de la relación con cada gimnasio:

- **Dueño/entrenador:** el `ownerUid` del gimnasio.
- **Alumno:** usuario con documento de membresía en ese gimnasio. Puede pertenecer a más de un gimnasio.

Al registrarse, el usuario elige "Crear mi gimnasio" o "Unirme a un gimnasio".

## 4. Modelo de datos (Firestore)

```
gyms/{gymId}                     nombre, ownerUid, cuotaMensual, moneda, diasAvisoVencimiento, createdAt
  members/{uid}                  uid, estado: pendiente | activo | rechazado | inactivo,
                                 nombre, email, foto (copia del perfil al pedir ingreso),
                                 fechaAlta, pagadoHasta (fecha o null)
    payments/{id}                monto, fechaPago, periodoDesde, periodoHasta
    routines/{id}                nombre, días → ejercicios (series, reps, pesoObjetivo)
    workoutLogs/{id}             fecha, ejercicios → series reales (reps, peso), editadoPor
```

La colección users/{uid} se crea cuando una feature la necesite; la versión 1 usa la copia del perfil guardada en members.

### Derivados

- **Estado de cuota** (calculado, no almacenado): al día si `pagadoHasta` es posterior a hoy; por vencer si faltan `diasAvisoVencimiento` días o menos (por defecto 7); vencido si ya pasó.
- **Registrar pago:** crea un documento en `payments` y extiende `pagadoHasta` un mes.
- **Lista de espera:** `members` con estado `pendiente`.
- **Gráficos semanales:** `workoutLogs` agrupados por semana (volumen total, progresión de peso por ejercicio).

## 5. Seguridad (reglas de Firestore)

- Cualquier usuario autenticado puede leer los gimnasios (nombre, cuota y datos de configuración) para poder buscarlos.
- Un alumno solo lee y escribe sus propios `workoutLogs`. No puede modificar su estado, `pagadoHasta`, pagos ni rutina. Puede crear su propia solicitud con estado `pendiente`.
- Solo el dueño modifica el gimnasio y lee/modifica los datos de sus alumnos; cualquier usuario autenticado puede leer el gimnasio (ver arriba).
- Un alumno no puede leer datos de otros alumnos.

Al no haber backend propio, las reglas son la única validación del servidor y se prueban de forma explícita.

## 6. Pantallas y flujo

**Entrada:** login → si no tiene gimnasio ni solicitud, elige crear o unirse → con solicitud pendiente ve "Esperando aprobación" → al ser aceptado entra a la app. Selector de gimnasio si pertenece a más de uno.

**Dueño/entrenador**
- Panel: contadores (al día, por vencer, vencidos, pendientes) y lista de alumnos filtrable por estado, con fecha de vencimiento y registro de pago con un toque.
- Solicitudes: aceptar / rechazar.
- Detalle de alumno: estado de cuota, historial de pagos, rutina editable, registros de entrenamiento editables, gráficos semanales.
- Configuración del gimnasio: nombre, cuota, días de aviso.

**Alumno** (pensado para usar en el celu mientras entrena)
- Rutina de hoy: ejercicios del día, carga de peso/reps por serie con botones grandes, precargando lo hecho la vez anterior.
- Mi progreso: gráficos semanales propios.
- Mi cuota: estado y vencimiento.

**PWA:** instalable (manifest, íconos); datos vistos y registros cargados sin señal se guardan localmente (caché de Firestore) y se sincronizan al volver la conexión.

## 7. Estructura del código

```
src/
  features/
    auth/        login, registro, elección de rol inicial
    gyms/        buscador, creación y configuración del gimnasio
    members/     solicitudes, lista de alumnos, estado de cuota
    payments/    registrar pagos e historial
    routines/    editor de rutina (dueño) y vista del día (alumno)
    workouts/    carga de pesos y reps, historial
    progress/    gráficos semanales
  lib/           firebase.ts, fechas, cálculo de estado de cuota
  components/    UI reutilizable (shadcn/ui)
firestore.rules
firebase.json    Hosting y emuladores
```

Cada feature accede a Firestore solo mediante sus propias funciones y hooks; las pantallas no llaman a Firebase directamente. La lógica de dominio (estado de cuota, próximo vencimiento, agrupado semanal) vive en funciones puras en `lib/`.

## 8. Manejo de errores

- Sin conexión: la app opera con caché y muestra un aviso discreto.
- Operaciones fallidas (p. ej. permiso denegado): mensaje claro en español y la pantalla queda en estado consistente.
- Estados vacío, de carga y de error definidos en cada lista y pantalla.

## 9. Pruebas

- **Vitest:** lógica pura (cuotas, vencimientos, agrupado semanal).
- **Emulador de Firestore:** pruebas de reglas de seguridad (alumno no lee a otro, no se aprueba a sí mismo, no modifica `pagadoHasta`; dueño no accede a otro gimnasio).
- **Playwright:** flujos extremo a extremo contra emuladores (alumno pide unirse → dueño acepta → registra pago).

## 10. Orden de construcción

1. Proyecto base, PWA y Firebase (emuladores incluidos).
2. Auth y elección de rol.
3. Gimnasios y solicitudes.
4. Panel de cuotas y pagos.
5. Rutinas y registro de entrenamientos.
6. Gráficos de progreso.
7. Pulido de UI y despliegue.

## 11. Fuera de alcance (v1)

Pagos online (Mercado Pago), notificaciones push, chat alumno–entrenador, panel de administración global de la plataforma.
