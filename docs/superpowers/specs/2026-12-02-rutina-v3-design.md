# Rutina v3: diseño

Fecha: 2026-12-02 · Estado: pendiente de aprobación

## 1. Objetivo

Convertir la checklist semanal actual en una app de entreno profesional, publicada gratis en GitHub Pages:

- Elegir **qué variante** de un ejercicio se ha hecho (p. ej. dominadas asistidas o jalón neutro).
- Apuntar **cada serie** con su **tipo** (calentamiento o efectiva), su **peso** y sus **repeticiones**.
- Guardar el entreno como **sesión con fecha**: nada se borra, se ve lo de la última vez y queda la base para el histórico y el dashboard.
- Dejar la app preparada para conectar **Supabase** (BBDD + login con email y contraseña) sin rehacerla.

Fuera de esta fase: conexión real a Supabase, login, sincronización entre móviles y dashboard con gráficas (fases 2 y 3, sección 9).

## 2. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Stack | Vite + React + TypeScript (estricto). Astro descartado: la app es casi toda interactiva. |
| Publicación | GitHub Pages (repo público `miguelruizmolina03/Rutina`), compilada y publicada por GitHub Actions. |
| Datos en esta fase | `localStorage` del navegador, con el mismo modelo que tendrá la BBDD. Exportar e importar copia en JSON. |
| Modelo | Sesiones con fecha por persona; cada serie es un registro. |
| Campos por serie | Tipo (calentamiento / efectiva), peso (kg), repeticiones. Nada más: sin RIR, sin notas, sin temporizador. |
| BBDD futura | Supabase (Postgres + Row Level Security). |
| Login futuro | Email y contraseña. |
| Visual | Evolucionar la identidad actual: lima, colores por día y figuras animadas; más sobria, más densa y con estructura de app. |

## 3. Qué dijo la revisión de la interfaz actual

Revisión con Impeccable (diseño + detector + capturas a 390 y 1440 px, claro y oscuro). Nota 24/40.

Lo que se conserva: sistema de tokens con `light-dark()`, un único acento, discos de día como discos de pesas, figuras que hacen una repetición y se paran al terminar, `prefers-reduced-motion` respetado, campos con etiqueta, áreas táctiles.

Lo que se corrige:

1. **[P0] Modelo de datos.** Un booleano y un texto de kg por ejercicio, guardados por **posición** (`lunes0`). No caben series, variantes ni historial; reordenar `routine.js` mueve los pesos de un ejercicio a otro.
2. **[P1] La tarjeta no tiene sitio para series.** Un campo de kg y un «Marcar» ambiguo (¿tras la serie 1 o la 4?).
3. **[P1] Puede abrir el día equivocado.** Prioriza el último día mirado sobre el de hoy y deja el hash fijo.
4. **[P1] Borrados sin red.** «Desmarcar día/semana» borran al instante, sin confirmar ni deshacer.
5. **[P2] Personas ambiguas.** Ambos avatares muestran «P», botones de 40 px, cambio de persona lejos del pulgar.
6. Menores: salto de encabezado h1 → h3 (detector), nombre accesible «Hecho: X» con texto visible «Marcar» (WCAG 2.5.3), aviso «Nuevo» que repite el consejo de la tarjeta, chips de músculos con el mismo peso que series y descanso, placeholder «0» que parece un dato, tres navegaciones de día a la vez, panel de semana enterrado a 2.500 px en móvil, `text-wrap: pretty` ausente en el aviso.

## 4. Modelo de datos

Identificadores estables en texto (`jalon-pecho`, `dominadas.asistida`) para el catálogo e `id` UUID (`crypto.randomUUID()`) para lo que crea el usuario. Fechas en ISO 8601; la fecha de sesión es local `YYYY-MM-DD`. Pesos y repeticiones son **números**, nunca texto.

```ts
type SetType = 'warmup' | 'working';            // calentamiento | efectiva

interface Variant   { id: string; name: string; fig: FigureKey }
interface Exercise  { id: string; name: string; tip: string; muscles: string[];
                      target: { sets: number; repsMin: number; repsMax: number; restSec: number };
                      variants: Variant[];       // la primera es la de por defecto; mínimo 1
                      isNew?: boolean }
interface DayPlan   { id: string; name: string; plate: 'r' | 'b' | 'y'; focus: string;
                      weekday: number;           // 1 = lunes … 7 = domingo (sugerencia, no obligación)
                      exercises: Exercise[] }

interface Profile   { id: string; name: string; color: 'lime' | 'sky' }
interface Session   { id: string; profileId: string; dayId: string; date: string;
                      startedAt: string; finishedAt: string | null; source: 'app' | 'legacy' }
interface SetLog    { id: string; sessionId: string; exerciseId: string; variantId: string;
                      order: number; type: SetType; kg: number | null; reps: number | null;
                      createdAt: string; updatedAt: string }

interface AppData   { schemaVersion: 3; profiles: Profile[]; activeProfileId: string;
                      theme: 'auto' | 'light' | 'dark';
                      sessions: Session[]; sets: SetLog[] }
```

Reglas:

- Una sesión por persona, día de rutina y fecha. Se crea al guardar la primera serie, no al abrir la pantalla.
- Una serie existe solo cuando se marca como hecha. Las filas sin marcar son sugerencias y no se guardan.
- Un ejercicio está **completo** cuando tiene al menos `target.sets` series efectivas en la sesión.
- Las series de calentamiento no cuentan para completar ni para el volumen.
- «La última vez» se busca por **persona + ejercicio + variante**: los kilos en máquina y con mancuernas no son comparables.
- La rutina (catálogo) vive en el código en esta fase. Las sesiones guardan `exerciseId` y `variantId`, así que cambiar el orden o añadir ejercicios ya no mueve datos.
- Migración: los datos de `rutina:v2` (kg por posición) se convierten en una sesión `source: 'legacy'` por persona y día, con una serie efectiva con ese peso y `reps: null`, para que la primera sugerencia salga con los kilos de siempre. Lo marcado como hecho en v2 no se migra (no tiene fecha).

Este modelo es casi literalmente el esquema SQL de la fase 2 (`profiles`, `sessions`, `set_logs`), con `profileId` sustituido por el usuario de Supabase.

## 5. Variantes propuestas

Primera de cada lista = por defecto. Los ejercicios con una sola variante no muestran selector. **Revisar antes de implementar** (es contenido, no diseño).

| Ejercicio | Variantes |
|---|---|
| Jalón al pecho | Agarre ancho · Agarre neutro estrecho · Agarre supino |
| Remo bajo en polea | Triángulo (neutro) · Barra ancha |
| Press inclinado | Mancuernas · Barra · Máquina Smith |
| Press en máquina abierto | Máquina |
| Prensa de piernas | Prensa 45° · Prensa horizontal |
| Extensión de cuádriceps | Bilateral · Unilateral |
| Curl inclinado | Mancuernas |
| Curl en banco predicador | Barra Z · Mancuerna · Máquina |
| Extensión tras nuca | Polea con cuerda · Mancuerna |
| Extensión de tríceps en polea | Cuerda · Barra |
| Press militar | Mancuernas · Máquina · Barra |
| Elevaciones laterales | Mancuernas · Polea |
| Press en máquina | Máquina |
| Aperturas | Contractora · Polea · Mancuernas |
| Remo espalda alta | Máquina · Polea |
| Dominadas | Libres · Asistidas en máquina · Con banda · Jalón neutro estrecho |
| Curl femoral | Tumbado · Sentado |
| Elevación de gemelos | De pie · Sentado · En prensa |

## 6. Interfaz

Modo Operate: lo primero es apuntar rápido entre series con una mano; la identidad vive en los detalles (discos de día, figuras, lima).

### Estructura

- **Móvil (< 720 px):** barra inferior de pestañas **Entreno · Historial · Ajustes**, con la persona activa visible en la cabecera. Desaparecen la barra flotante de días y el panel lateral al final de la página.
- **Escritorio (≥ 1024 px):** barra lateral con las mismas secciones y la persona; contenido a una columna ancha. La ficha de ejercicio se abre como panel lateral a la derecha en lugar de hoja inferior.
- Navegación por hash (`#/entreno/lunes`, `#/historial`, `#/ajustes`) para que recargar en GitHub Pages nunca dé 404.

### Entreno

- Cabecera compacta: selector de día (segmentado con disco de color y `3/6`), foco del día, fecha y estado de la sesión («Sin empezar», «En curso · 24 min», «Terminado»).
- **Día inicial:** sesión en curso de hoy si existe → día cuyo `weekday` es hoy → siguiente día de la rotación tras la última sesión → primero. El hash solo manda si viene en el enlace al abrir.
- **Tarjeta de ejercicio** (resumen, una columna, densa): figura pequeña, nombre, variante elegida, objetivo `4 × 10-12 · 90 s` en mono, progreso `2/4` efectivas con marcas, y «Última vez: 40 kg × 10». Los músculos pasan a una línea discreta. Al completar, borde lima y la figura se para (como ahora).
- Toda la tarjeta abre la **ficha del ejercicio**.

### Ficha del ejercicio (hoja inferior en móvil, panel en escritorio)

1. Cabecera: figura, nombre, consejo y objetivo.
2. **Variante:** control segmentado (o lista si hay más de 3). Cambiarla cambia la sugerencia de «última vez». Las series ya guardadas conservan su variante; si se cambia con series hechas, se avisa en línea.
3. **Tabla de series:** una fila por serie con:
   - Etiqueta de tipo como interruptor: **C** (calentamiento, contorno) / número de serie efectiva (`1`, `2`…) en relleno. Pulsar cambia el tipo.
   - **Kg** con stepper −/+ de 2,5 y campo numérico (`inputmode="decimal"`, acepta coma).
   - **Reps** con stepper −/+ de 1.
   - **Check** para guardar la serie. Marcada: fila en lima tenue, valores fijos; volver a pulsar la desmarca (y la borra, con deshacer).
   - Filas sugeridas: tantas efectivas como `target.sets`, rellenas con lo de la última vez de esa variante (texto atenuado hasta tocarlas). Sin historial: kg vacío y reps = `repsMax`.
4. Botones **+ Calentamiento** (inserta arriba) y **+ Serie**. Borrar fila: deslizar o menú de la fila, siempre con deshacer.
5. Pie: «Anterior / Siguiente ejercicio» en la zona del pulgar.

### Fin de sesión

- Botón «Terminar entreno» cuando hay al menos una serie. Muestra un resumen: ejercicios hechos, series efectivas, volumen (kg × reps de efectivas) y comparación con la sesión anterior del mismo día (↑/↓ por ejercicio). Sin confeti.
- Se puede reabrir una sesión terminada del mismo día.

### Historial

- Lista de sesiones por fecha (persona activa): día, duración, series efectivas y volumen.
- Detalle de sesión: ejercicios con variante y series (C/E, kg × reps). Editable.
- Por ejercicio: últimas sesiones de cada variante (tabla). Las gráficas son la fase 3.

### Ajustes

- Personas: nombres y color (lima o azul), para no confundir los avatares.
- Tema: automático, claro u oscuro.
- Datos: exportar JSON, importar JSON (validado, con vista previa de lo que se va a importar) y borrar todo (con confirmación escribiendo el nombre de la persona).
- Pie con versión de la app y aviso de que los datos están solo en este navegador.

### Estados y feedback

- Toast con **Deshacer** (6 s) para toda acción destructiva: borrar serie, desmarcar, borrar sesión. Sustituye a «Desmarcar día/semana», que desaparecen.
- `aria-live` anuncia «Serie 2 guardada: 40 kg × 10» y «Ejercicio completo».
- Estados vacíos que enseñan: «Aún no hay sesiones. Abre un ejercicio y marca tu primera serie».
- Error de guardado (modo privado o cuota llena) en banner persistente, como ahora.

### Sistema visual (evolución)

- Se mantienen tokens, lima como único acento, colores de día, figuras y radios.
- **Tipografía:** Satoshi para toda la interfaz y JetBrains Mono para números; Cabinet Grotesk solo en el título de día y en el resumen de fin de sesión. Escala fija en rem (1.125–1.2).
- **Menos cristal:** `backdrop-filter` solo en barras fijas; tarjetas opacas con borde de 1 px. Se quitan el grano y la mitad de los brillos ambientales.
- **Densidad 6/10:** tarjetas de 72–96 px de alto en móvil para ver 5–6 ejercicios sin scroll.
- **Movimiento:** hoja inferior 240 ms con `cubic-bezier(.32,.72,0,1)`; botones `scale(.97)`; fila guardada con transición de color 160 ms; sin animación en steppers ni en navegación por teclado; nada de entrada escalonada al cambiar de día (se ve decenas de veces por sesión).
- Se corrigen: jerarquía de encabezados, etiqueta visible = nombre accesible, 44 px mínimo, `text-wrap: pretty`, placeholder «—» atenuado.
- DESIGN.md se reescribe con estas reglas.

## 7. Seguridad

### En esta fase (sin BBDD)

- **Sin HTML inyectado.** React escapa todo el texto. Única excepción: las figuras SVG, que son cadenas estáticas del propio código, se pintan en un único componente `Figure` y nunca reciben datos del usuario.
- **Content-Security-Policy** en `<meta>` (Pages no permite cabeceras propias): `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'`. Sin scripts en línea (el del tema pasa a un archivo). En la fase 2 se añade el dominio de Supabase a `connect-src`.
- **Validación de todo lo que entra:** lo leído de `localStorage` y lo importado pasa por esquemas `zod`; si no valida se descarta con aviso, nunca rompe la app. Importación limitada a 5 MB.
- **Límites numéricos:** kg 0–999 en pasos de 0,25; reps 0–999 enteras; nombres de persona ≤ 24 caracteres.
- **Clave propia** `rutina:v3`: todas las páginas `*.github.io` de la misma cuenta comparten `localStorage`, así que la clave lleva prefijo y no se guarda nada sensible.
- **Dependencias mínimas** (react, react-dom, zod) con `package-lock.json`, `npm ci`, Dependabot semanal para npm y Actions, y `npm audit --audit-level=high` en CI.
- **GitHub Actions** con permisos mínimos (`contents: read`; `pages: write` e `id-token: write` solo en el job de publicación), acciones fijadas por SHA, sin secretos (no hacen falta).
- Recomendado a Miguel (es quien administra el repo): proteger `main` para que solo entre por PR con CI en verde.

### En la fase 2 (Supabase), ya decidido para no improvisar

- En la página solo van la URL del proyecto y la **clave `anon`/publishable**, que son públicas por diseño. La clave `service_role` nunca sale del panel de Supabase ni entra en el repo.
- **Row Level Security activada en todas las tablas**, con políticas `user_id = auth.uid()` para leer, crear, modificar y borrar. Sin RLS, la clave pública daría acceso a todo.
- Login con email y contraseña: confirmación de email activada, contraseña mínima de 10 caracteres, **registros públicos desactivados** tras crear las dos cuentas (o alta por invitación desde el panel), URLs de redirección limitadas al dominio de Pages.
- El token de sesión vive en `localStorage`; la defensa principal frente a XSS es la CSP estricta y no inyectar HTML.
- Copia de seguridad: exportación JSON desde la app (el plan gratuito no incluye backups automáticos). El proyecto se pausa tras 7 días sin uso; se reactiva desde el panel sin perder datos.

## 8. Publicación en GitHub Pages

- `vite.config.ts` con `base: '/Rutina/'`.
- Workflow `deploy.yml`: en push a `main`, `npm ci` → lint → typecheck → tests → audit → build → `actions/upload-pages-artifact` → `actions/deploy-pages`.
- **Requiere un cambio manual de Miguel** (administrador): Settings → Pages → Source: «GitHub Actions». Hasta entonces Pages sigue sirviendo la versión actual desde la rama.
- Misma URL y mismo origen: los datos de `rutina:v2` que ya hay en cada móvil se migran solos.
- `full-body.html` se conserva en `public/` como redirección.

## 9. Fases siguientes (no se implementan ahora)

- **Fase 2: Supabase.** *Hecha.* Tablas `profiles`, `sessions`, `set_logs` con RLS, más `spaces` y `space_members` para que las dos cuentas compartan los datos (unirse con código). Login en Ajustes. En lugar de un `SupabaseRepository`, el repositorio local se mantiene como fuente inmediata y un motor de sincronización (`src/data/sync/`) sube las diferencias (cola persistente sin conexión, borrados como `deleted_at`) y baja lo cambiado por hora de servidor; gana la última escritura. Primera unión: si el móvil tiene entrenos que la nube no tiene, pregunta si juntarlos. Guía: `supabase/README.md`.
- **Fase 3: Dashboard.** Evolución de peso por ejercicio y variante, volumen semanal por grupo muscular, récords personales, constancia. Lee de Supabase con consultas SQL (vistas).
- Opcional: PWA instalable y con funcionamiento sin conexión.

## 10. Criterios de aceptación de esta fase

- Se puede elegir variante, añadir series de calentamiento y efectivas con kg y reps, y guardarlas con un toque cada una.
- Al volver otro día, la ficha sugiere lo de la última vez de esa variante.
- El historial muestra las sesiones con sus series; nada se pierde al cambiar de día o de semana.
- Ninguna acción borra datos sin opción de deshacer o confirmación.
- Los datos de v2 se migran sin pérdida de kilos.
- `npm run lint`, `typecheck`, `test` y `build` pasan en CI; la app se publica en `miguelruizmolina03.github.io/Rutina/`.
- El detector de Impeccable no da avisos y las capturas a 390 y 1440 px, en claro y oscuro, están revisadas.
