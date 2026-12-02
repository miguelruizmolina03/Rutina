# Rutina

App de entreno para dos personas: rutina de 3 días, variantes de cada ejercicio, series de calentamiento y efectivas con su peso y repeticiones, e historial de sesiones. Publicada en GitHub Pages: <https://miguelruizmolina03.github.io/Rutina/>.

## Qué hace

- **Entreno:** el día de hoy a la vista (o el que toque en la rotación). Cada ejercicio muestra la variante, el objetivo, lo que hiciste la última vez y cuántas series efectivas llevas.
- **Ficha del ejercicio:** eliges la variante y apuntas cada serie: tipo (**C** calentamiento o número de serie efectiva), kg y repeticiones. Las filas salen rellenas con lo de la última vez con esa variante; un toque al check y queda guardada. Quitar una serie se puede deshacer.
- **Sesiones con fecha:** cada entreno se guarda con su fecha y no se borra al cambiar de semana. «Terminar entreno» muestra un resumen (series, volumen y si mejoras respecto a la última vez).
- **Historial:** sesiones por fecha, detalle de cada una y tabla por ejercicio y variante.
- **Ajustes:** nombres y color de cada persona, tema claro u oscuro, exportar e importar una copia en JSON y borrar todo.

> Los datos viven en el navegador de cada móvil (`localStorage`, clave `rutina:v3`). Exporta una copia de vez en cuando. La conexión con Supabase está planificada (fase 2).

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
- `fig` es una figura de [`src/domain/figures-data.js`](src/domain/figures-data.js).
- `isNew: true` muestra la etiqueta «Nuevo».

## Estructura

```
src/domain/     Tipos, catálogo de la rutina, figuras y lógica pura de sesiones
src/data/       Validación (zod), repositorio local, migración de la v2 y exportar/importar
src/state/      Estado global y acciones (con deshacer)
src/ui/         Piezas comunes: estructura, iconos, figuras, avisos, rutas, formatos
src/features/   Pantallas: workout (entreno y ficha), history, settings
src/styles/     Tokens, base y fuentes
public/         Fuentes, favicon, script del tema y redirección de full-body.html
docs/           Diseño y plan de la v3
```

## Publicación

GitHub Actions compila y publica en Pages en cada push a `main` ([`deploy.yml`](.github/workflows/deploy.yml)); cada PR pasa lint, tipos, pruebas, auditoría y build ([`ci.yml`](.github/workflows/ci.yml)).

**Una sola vez, quien administra el repo:** Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Seguridad

- Content-Security-Policy estricta en `<meta>` (GitHub Pages no permite cabeceras): solo recursos propios, sin scripts ni estilos en línea.
- Todo lo que se lee del navegador o se importa se valida con zod; datos dañados no rompen la app (se guarda una copia en `rutina:v3:descartado`).
- Dependencias mínimas y fijadas, Dependabot semanal y `npm audit` en CI. Acciones de GitHub fijadas por SHA y con permisos mínimos.
- Para la fase 2 (Supabase) ver la sección 7 de [`docs/superpowers/specs/2026-12-02-rutina-v3-design.md`](docs/superpowers/specs/2026-12-02-rutina-v3-design.md).
