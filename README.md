# Forge

**Forge** (repo `Rutina`) es una app de entreno para dos personas: rutina de 3 días, variantes de cada ejercicio, series de calentamiento y efectivas con su peso y repeticiones, e historial de sesiones. Publicada en GitHub Pages: <https://miguelruizmolina03.github.io/Rutina/>.

## Qué hace

- **Marca y entrada:** logotipo de tres discos que crecen (los colores de Lunes, Martes y Miércoles) con el punto lima. Al abrir la app, una animación de 1,6 s hecha con Motion (`src/ui/Intro.tsx`, en un trozo aparte); un toque la salta y no se muestra con «reducir movimiento».

- **Entreno:** el día de hoy a la vista (o el que toque en la rotación). Cada ejercicio muestra la variante, el objetivo, lo que hiciste la última vez y cuántas series efectivas llevas.
- **Quitar ejercicios de hoy:** en Lunes, Martes o Miércoles, «Editar ejercicios de hoy» quita los que no vayas a hacer en ese entreno (mientras no esté terminado y no tengan series). Solo vale para hoy: la próxima vez la rutina vuelve completa. Se guarda en el móvil (`rutina:quitados`).
- **Día Libre:** después de Lunes, Martes y Miércoles, un cuarto día en el que cada persona elige cualquier ejercicio de los tres, con sus series y repeticiones de siempre. La lista se guarda en ese móvil (clave `rutina:libre`); las series se sincronizan como las de cualquier día. Se puede asociar a cualquier día: «Hoy hago el Libre» desde la rutina que estés viendo, «Hacer el Libre hoy» dentro del Libre, o marcando los próximos 7 días. Ese día la app abre en Libre; si era lunes, martes o miércoles, esa rutina se salta y la rotación sigue con la siguiente (de jueves a domingo es un extra y no mueve la rotación). Los días asignados también se guardan en el móvil (`rutina:libre-dias`).
- **Ficha del ejercicio:** eliges la variante y apuntas cada serie: tipo (**C** calentamiento o número de serie efectiva), kg y repeticiones. Las filas salen rellenas con lo de la última vez con esa variante; un toque al check y queda guardada. Para quitar una fila (guardada o sugerida), desliza a la izquierda o, con ratón, pulsa la papelera; se puede deshacer.
- **Sesiones con fecha:** cada entreno se guarda con su fecha y no se borra al cambiar de semana. «Terminar entreno» muestra un resumen (series, volumen y si mejoras respecto a la última vez).
- **Historial:** sesiones por fecha, detalle de cada una (con «Editar series» para corregir kg, reps o tipo, añadir o borrar series) y tabla por ejercicio y variante.
- **Ajustes:** nombres y color de cada persona, tema claro u oscuro, cuenta y sincronización, exportar e importar una copia en JSON y borrar todo.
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
