# Forge

**Forge** (repo `Rutina`) es una app de entreno para dos personas: rutina de 3 días, variantes de cada ejercicio, series de calentamiento y efectivas con su peso y repeticiones, e historial de sesiones. Publicada en GitHub Pages: <https://miguelruizmolina03.github.io/Rutina/>.

## Qué hace

- **Marca y entrada:** logotipo de tres discos que crecen (los colores de Lunes, Martes y Miércoles) con el punto lima. Al abrir la app, una animación de 1,6 s hecha con Motion (`src/ui/Intro.tsx`, en un trozo aparte); un toque la salta y no se muestra con «reducir movimiento».

- **Esta semana (Entreno):** de lunes a domingo, con una tira de 7 días. Lunes, Martes y Miércoles tienen su rutina; cualquier día puede tener un Libre; el resto es descanso. Los días ya pasados salen **bloqueados** (se ven, no se cambian; para corregir algo, desde el Historial) y los que vienen se ven pero no se apuntan hasta su día. Cada lunes la semana empieza de cero y lo anterior queda en el Historial.
- **Editar el entreno de hoy:** en la rutina del día, «Editar ejercicios de hoy» quita o **añade** ejercicios de cualquier día; «Volver a la rutina» lo deshace. «Hoy hago un Libre» la cambia por un Libre. Solo vale para hoy.
- **Libre:** cualquier día, «Añadir un Libre hoy» y elegir ejercicios de los tres días (empieza vacío). Cada Libre queda en su fecha: el viernes se ve el del jueves y se puede hacer otro. Lo elegido y lo cambiado se guarda en el móvil (`rutina:dias`); las series se sincronizan.
- **Ficha del ejercicio:** eliges la variante y apuntas cada serie: tipo (**C** calentamiento o número de serie efectiva), kg y repeticiones. Las filas salen rellenas con lo de la última vez con esa variante; un toque al check y queda guardada. Para quitar una fila (guardada o sugerida), desliza a la izquierda o, con ratón, pulsa la papelera; se puede deshacer.
- **Sugerencia de progresión:** doble progresión. Si la última vez hiciste el máximo de repeticiones en todas las series efectivas, propone subir peso (2,5 kg; 1 kg por debajo de 10 kg) y volver al mínimo; si no, mismo peso y una repetición más; por debajo del mínimo, mantener. «Usar» lo pone en las series que aún no has tocado.
- **Récords personales:** por ejercicio y variante, en peso máximo y en 1RM estimado (Epley). La primera vez no cuenta. Al batir uno sale un aviso en la ficha y la serie lleva un trofeo, también en el Historial.
- **Temporizador de descanso (opcional):** apagado salvo que se encienda en Ajustes › Entreno (solo en ese móvil). Arranca al guardar una serie efectiva con el descanso del ejercicio, con ±15 s y saltar; al acabar vibra y pita.
- **Sesiones con fecha:** cada entreno se guarda con su fecha y no se borra al cambiar de semana. «Terminar entreno» muestra un resumen (series, volumen y si mejoras respecto a la última vez).
- **Historial:** sesiones agrupadas por semana, detalle de cada una (con «Editar series» para corregir kg, reps o tipo, añadir o borrar series, y los récords marcados) y tabla por ejercicio y variante. Con la nube, en los entrenos de los demás se reacciona con 💪🔥👏🏆😮 y en los tuyos ves quién ha reaccionado.
- **Progreso (dashboard):** mapa del cuerpo de frente y espalda con cada músculo coloreado por sus series efectivas (sin trabajar, bajo, objetivo 10-20 por semana o por encima). Al tocar o pasar por un músculo: series de la semana y de 4 semanas, último entreno, evolución de 8 semanas con la franja del objetivo y los ejercicios que lo trabajan con su mejor marca. «Esta semana» / «Últimas 4 semanas» y lista de todos los músculos. Cuenta 1 serie para el músculo principal del ejercicio y 0,5 para los secundarios. Arriba, la **racha** (semanas seguidas con algún entreno) y los totales; abajo, la **gráfica por ejercicio** (peso máximo, 1RM estimado o volumen por sesión, con los récords marcados y la tabla) y los **logros**.
- **Logros, colores y marcos:** los logros se calculan de los entrenos (no se guardan aparte) y desbloquean colores especiales y marcos de foto, que se eligen en Ajustes › Personas. Los de invitar amigos y los de Forge Pro se ven con candado pero aún no se pueden conseguir.
- **Ajustes:** nombre, color, foto y marco de cada persona, temporizador de descanso, tema claro u oscuro, cuenta y sincronización, exportar e importar una copia en JSON y borrar todo.
- **Nube (opcional):** con Supabase configurado, la app pide entrar antes de nada (con recuperación de contraseña por email) y los dos compartís un espacio: lo que apunta uno lo ve el otro. Funciona sin cobertura y sube los cambios al volver la red. Cerrar sesión borra lo guardado en ese móvil.

> Los datos se guardan siempre al instante en el navegador (`localStorage`, clave `rutina:v3`). Con la nube activada, además se sincronizan con Supabase. Cómo activarla: [`supabase/README.md`](supabase/README.md).

## Desarrollo

Requiere Node 22 o superior.

```bash
npm install
npm run dev        # http://localhost:5173/Rutina/
npm test           # pruebas (Vitest)
npm run lint
npm run typecheck
npm run build      # genera dist/
npm run preview    # sirve dist/ como en producción, con la CSP activa
```

## Cambiar la rutina

Todo está en [`src/domain/catalog.ts`](src/domain/catalog.ts): días, ejercicios, objetivos (`t(series, repsMin, repsMax, descansoEnSegundos)`) y variantes.

- Los **ids** de ejercicio y variante son estables: las series guardadas apuntan a ellos. Cambiar nombres, consejos u orden es seguro; cambiar un id que ya tiene series las deja huérfanas.
- La primera variante de la lista es la de por defecto. Un ejercicio con una sola variante no muestra selector.
- `fig` es una figura de [`src/domain/figures-data.js`](src/domain/figures-data.js). Cada variante puede tener la suya (tercer valor de la lista de variantes, p. ej. `['supino', 'Agarre supino', 'jalon-supino']`); si no, usa la del ejercicio. La figura de la variante elegida se ve en la ficha, en la tarjeta del día, en el historial y en el resumen.
- `isNew: true` muestra la etiqueta «Nuevo».

## Estructura

```
src/domain/     Tipos, catálogo de la rutina, figuras y lógica pura de sesiones
src/data/       Validación (zod), repositorio local, migración de la v2 y exportar/importar
src/data/sync/  Sincronización con Supabase: filas, diferencias, mezcla y motor sin conexión primero
src/state/      Estado global y acciones (con deshacer)
src/ui/         Piezas comunes: estructura, iconos, figuras, avisos, rutas, formatos
src/features/   Pantallas: workout (entreno y ficha), history, settings
src/styles/     Tokens, base y fuentes
public/         Fuentes, favicon, script del tema y redirección de full-body.html
docs/           Diseño y plan de la v3
supabase/       Esquema SQL con RLS y guía para conectar el proyecto
```

## Publicación

GitHub Actions compila y publica en Pages en cada push a `main` ([`deploy.yml`](.github/workflows/deploy.yml)); cada PR pasa lint, tipos, pruebas, auditoría y build ([`ci.yml`](.github/workflows/ci.yml)).

**Una sola vez, quien administra el repo:** Settings → Pages → Build and deployment → Source: **GitHub Actions**.

Para la nube, el build lee las variables del repo `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` (ver [`supabase/README.md`](supabase/README.md)). Sin ellas se publica igual, sin nube.

## Seguridad

- Content-Security-Policy estricta en `<meta>` (GitHub Pages no permite cabeceras): solo recursos propios, sin scripts ni estilos en línea.
- Todo lo que se lee del navegador o se importa se valida con zod; datos dañados no rompen la app (se guarda una copia en `rutina:v3:descartado`).
- Dependencias mínimas y fijadas, Dependabot semanal y `npm audit` en CI. Acciones de GitHub fijadas por SHA y con permisos mínimos.
- **Supabase:** en la web solo van la URL y la clave publishable, públicas por diseño. Row Level Security en todas las tablas: solo los miembros de un espacio leen y escriben sus filas, nadie puede borrar filas (solo marcarlas) y a un espacio solo se entra con su código. Registros públicos desactivados: las cuentas se crean desde el panel.
- La CSP solo añade el dominio del proyecto de Supabase a `connect-src`, y solo si está configurado. `supabase-js` se carga aparte, cuando hace falta.
- La sesión de Supabase vive en `localStorage` (clave `rutina:auth`). Todas las páginas `*.github.io` de la misma cuenta comparten ese almacenamiento: no publiques en esa cuenta páginas de terceros.
- Lo que baja de la nube se valida con zod igual que lo local.
- El esquema tiene pruebas de RLS ejecutadas contra Postgres; el motor de sincronización, pruebas con dos «móviles» contra un servidor en memoria.
