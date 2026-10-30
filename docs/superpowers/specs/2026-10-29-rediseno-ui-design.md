# Rediseño de la interfaz — Diseño

Fecha: 2026-10-29
Estado: diseño aprobado por secciones, pendiente de revisión del documento completo.
Complementa a: `2026-10-29-gestion-gimnasio-design.md` (el spec funcional). Este documento solo cambia **cómo se ve** la app; no cambia datos, reglas de seguridad ni lógica.

## 1. Objetivo

Pasar de una interfaz shadcn casi sin personalizar (fondo blanco, tarjetas planas, un toque de naranja) a una app con identidad propia, que se vea como una aplicación deportiva profesional, cómoda en el celular y en la compu.

## 2. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Estilo | **Oscuro deportivo** (maqueta "A"): fondo casi negro, naranja eléctrico, títulos grandes en mayúsculas |
| Modo de color | Solo oscuro. Se eliminan los valores del tema claro |
| Tipografía | **Archivo expandida** para títulos, números grandes y botones; Geist (ya instalada) para texto de lectura |
| Dispositivos | Celular y compu: barra inferior en el celular, menú lateral en pantallas anchas |
| Extras incluidos | Pantalla de ingreso con impacto; íconos, avatares con iniciales y estados vacíos; animaciones suaves y esqueletos de carga |
| Enfoque técnico | Re-tematizar lo existente: tokens en `index.css` + ajuste de los componentes shadcn actuales. No se reemplaza la librería |

## 3. Base visual

### 3.1 Colores (tokens de shadcn, solo `:root`, sin bloque `.dark`)

| Token | Valor | Uso |
|---|---|---|
| `--background` | `#0b0d10` | Fondo de la app |
| `--foreground` | `#f4f4f5` | Texto principal |
| `--card` / `--popover` | `#14171c` | Tarjetas y menús |
| `--card-foreground` / `--popover-foreground` | `#f4f4f5` | Texto sobre tarjetas |
| `--primary` | `#ff5a1f` | Botones principales, números destacados, sección activa |
| `--primary-foreground` | `#0b0d10` | Texto sobre naranja (oscuro, no blanco) |
| `--secondary` / `--muted` / `--accent` | `#1b1f26` | Superficies secundarias y hover |
| `--secondary-foreground` / `--accent-foreground` | `#f4f4f5` | Texto sobre esas superficies |
| `--muted-foreground` | `#9aa0ab` | Texto secundario |
| `--border` | `#22262d` | Bordes de tarjetas |
| `--input` | `#656d7b` | Borde de campos (contraste ≥ 3:1 contra fondo y tarjeta, verificado por test) |
| `--ring` | `#ff5a1f` | Foco visible |
| `--destructive` | `#f87171` | Errores (sobre fondo rojo translúcido) |
| `--success` | `#22c55e` | Estado "al día" (Plan 2) |
| `--warning` | `#f59e0b` | Estado "por vencer" y aviso sin conexión (Plan 2) |
| `--danger` | `#ef4444` | Estado "vencido" (Plan 2) |

Se declara `color-scheme: dark` y se actualizan `theme-color` (en `index.html`) y `theme_color`/`background_color` del manifest a `#0b0d10`.

### 3.2 Forma y tipografía

- `--radius`: `0.875rem` (14 px). Tarjetas con borde fino de 1 px en lugar de sombra.
- Títulos de pantalla, números grandes y botones: Archivo (variable, eje de ancho), mayúsculas. Títulos con `font-stretch: 125%`, peso 800, `letter-spacing: -0.01em`. Botones con `font-stretch: 112%`, peso 700, `letter-spacing: 0.04em`.
- Las mayúsculas se aplican con CSS (`text-transform: uppercase`); el texto real del DOM no cambia ("Hola, Alumna Uno" sigue siendo ese texto), para no romper los tests ni los lectores de pantalla.
- Texto de lectura, etiquetas y campos: Geist Variable (sin cambios).
- Las fuentes se empaquetan con `@fontsource-variable/archivo` importando solo el subconjunto latino, para no engordar el bundle ni el caché de la PWA. No se carga ninguna fuente desde internet.
- Zonas táctiles de 44 px o más (se mantiene la regla del spec funcional).

## 4. Estructura y navegación

**Menos de 768 px (celular):**
- Cabecera compacta: selector de gimnasio con aspecto de pastilla oscura, botón "+" para agregar otro gimnasio y menú de usuario con avatar de iniciales que contiene **Salir**.
- Barra inferior fija con ícono + etiqueta (dueño: Panel, Solicitudes con contador naranja, Alumnos, Ajustes). La sección activa va en naranja.
- Una columna de contenido con márgenes laterales.

**768 px o más (compu):**
- Menú lateral fijo a la izquierda (≈ 240 px): logo, selector de gimnasio, navegación vertical con íconos y, abajo, avatar con **Salir**.
- Contenido centrado, ancho máximo ≈ 960 px. Las listas de solicitudes y alumnos usan 2 columnas.

**Configuración de navegación:** las entradas del menú de cada rol (dueño, alumno) viven en una sola estructura de datos que consumen la barra inferior y el menú lateral. Los Planes 2 y 3 agregan entradas ahí, sin tocar el diseño. El alumno hoy tiene una sola entrada (Inicio).

**Se conserva:** el selector de gimnasio sigue siendo un `<select>` nativo con `aria-label="Gimnasio activo"` (accesible y cómodo en el celular), solo restilizado. La navegación del dueño conserva `aria-label="Panel del dueño"`. El aviso de "sin conexión" pasa a una franja ámbar (`--warning`) arriba de todo.

## 5. Pantallas

- **Ingreso:** pantalla completa oscura con un resplandor naranja suave arriba (degradado radial en CSS, sin imágenes), logo, título gigante "ENTRÁ A TU GIMNASIO" y una tarjeta con el botón de Google y el formulario de email. Botón principal naranja. Se conservan todos los textos y etiquetas actuales ("Registrate"/"Ingresá", "Ingresar"/"Crear cuenta", "Nombre", "Email", "Contraseña", "Continuar con Google").
- **Elegir cómo empezar:** dos tarjetas grandes con ícono: "Crear mi gimnasio" (dueño o entrenador) y "Unirme a un gimnasio" (alumno). Siguen siendo enlaces con esos nombres accesibles.
- **Crear gimnasio y Ajustes:** el formulario dentro de una tarjeta; foco naranja en cada campo; el campo de cuota lleva el signo `$` dentro. Se conservan las etiquetas actuales.
- **Buscar y unirme:** campo de búsqueda con lupa; cada gimnasio como tarjeta con un cuadrado naranja con su inicial; el estado de la solicitud como etiqueta.
- **Estado de la solicitud** (esperando, rechazada, inactiva): ícono grande con halo, título en Archivo, descripción y botones debajo. Se conservan los textos "Esperando aprobación", "Solicitud rechazada", "Membresía inactiva".
- **Panel del dueño:** "HOLA, <NOMBRE>", nombre del gimnasio y dos fichas con números naranjas grandes (solicitudes pendientes, alumnos activos) que enlazan a cada lista. No se agrega contenido nuevo: el Plan 2 llena este panel con los estados de cuota. Se conserva el `<h1>` con el nombre del gimnasio.
- **Solicitudes y Alumnos:** tarjetas con avatar de iniciales, nombre, email y botones. "Aceptar" naranja lleno, "Rechazar" con borde; "Dar de baja"/"Reactivar" con borde. Se conservan los `aria-label` actuales ("Aceptar a <nombre>", "Rechazar a <nombre>").
- **Inicio del alumno:** saludo grande ("Hola, <nombre>"), tarjeta del gimnasio con franja naranja y espacios marcados "Próximamente" para Rutina y Cuota.

## 6. Piezas reutilizables nuevas

| Pieza | Responsabilidad |
|---|---|
| `Avatar` | Muestra las iniciales de un nombre sobre un color determinístico |
| `initials(name)` | Función pura: iniciales (máximo 2 letras) de un nombre; maneja nombres vacíos, espacios extra y emojis |
| `avatarColor(name)` | Función pura: devuelve siempre el mismo color de una paleta de 6 tonos oscuros con texto claro para el mismo nombre |
| `Skeleton` | Bloque con pulso para estados de carga (componente shadcn) |
| `StatTile` | Ficha con número grande en naranja, etiqueta y enlace opcional |
| `EmptyState` | Ícono en círculo, mensaje corto y botón opcional |
| `PageHeader` | Título de pantalla en Archivo con descripción y acción opcionales |
| Configuración de navegación | Lista de entradas por rol (ruta, etiqueta, ícono, contador opcional) |

Los íconos salen de `lucide-react` (ya instalado).

## 7. Movimiento y carga

- Transiciones de 150 a 200 ms en hover, foco y presión; los botones se hunden un poco al tocarlos.
- Cada pantalla entra con un fundido y un desplazamiento vertical de 8 px.
- El texto "Cargando…" se reemplaza por esqueletos en listas y por el logo pulsando en la carga de sesión. La pantalla de error de sesión usa el mismo estilo visual.
- Todo movimiento se desactiva con `prefers-reduced-motion: reduce`.

## 8. Verificación

- **Nada se rompe:** deben seguir pasando los 29 tests unitarios, los 35 de reglas de seguridad y los 2 E2E, sin cambiar sus selectores. Los nombres accesibles que usan los tests no cambian.
- **Pruebas nuevas:**
  - Unitarias de `initials` y `avatarColor` (determinismo, casos borde).
  - Un test que calcula el contraste de los pares texto/fondo del tema: mínimo 4,5:1 para texto normal y 3:1 para texto grande (títulos).
  - Un test E2E que comprueba que los botones principales miden 44 px o más de alto en tamaño celular.
- **Verificación visual:** capturas de cada pantalla con los emuladores, en 390×844 y 1280×800, revisadas una por una antes de dar la tarea por terminada. Las capturas no se suben al repositorio.
- **Accesibilidad:** foco siempre visible, etiquetas asociadas a sus campos, `prefers-reduced-motion` respetado.

## 9. Alcance y entrega

**Entra:** todo lo descrito arriba.

**No entra:** cambios de datos, reglas de seguridad o lógica; modo claro; logo o íconos de instalación nuevos (solo cambian los colores del manifest); ilustraciones o fotos; contenido nuevo (rutinas, cuotas, gráficos: llegan en los Planes 2 y 3, aquí solo hay espacios "Próximamente").

**Entrega:** trabajo en la rama `ui-redesign`, una tarea por pieza con su revisión (como en el Plan 1). Quienes implementan aplican las skills `frontend-design` y `ui-ux-pro-max`. Antes de mergear a `main` se muestran las capturas. El merge y el push a GitHub se hacen recién con la revisión final limpia.
