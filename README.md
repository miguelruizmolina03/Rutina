# Rutina 3 días

App web estática para seguir la rutina de gimnasio entre dos personas. Sin dependencias ni build: se abre `index.html` en el navegador (también funciona con doble clic, desde `file://`).

## Qué hace

- Un día a la vista, con chips para cambiar de día (en móvil, barra flotante inferior). Se puede enlazar a un día con `index.html#martes`.
- Selector de persona en la barra superior. Cada persona tiene sus ejercicios marcados y sus kilos.
- Marcar ejercicio como hecho, apuntar los kilos usados y ver el progreso del día y de la semana en el panel lateral.
- «Desmarcar día» y «Desmarcar semana» solo afectan a quien está entrenando; los kilos se mantienen.
- Los nombres se cambian con el lápiz del panel «Personas».
- Todo se guarda en `localStorage` del navegador (clave `rutina:v2`). Lo marcado con la versión anterior pasa a la persona 1.

> Los datos viven en cada navegador: si cada uno usa su móvil, cada móvil tiene su copia.

## Estructura

```
index.html          Estructura de la página
full-body.html      Redirección a index.html (enlaces antiguos)
DESIGN.md           Sistema de diseño: colores, tipografía, componentes y prohibiciones
css/fonts.css       @font-face de las fuentes locales
css/styles.css      Estilos
js/routine.js       Datos de la rutina (lo único que hay que tocar para cambiar ejercicios)
js/figures.js       Figuras SVG de cada ejercicio
js/icons.js         Iconos de Phosphor (copia de assets/icons/)
js/store.js         Guardado por persona en localStorage
js/app.js           Pintado de la página y eventos
assets/fonts/       Satoshi, Cabinet Grotesk y JetBrains Mono (woff2)
assets/icons/       SVG originales de Phosphor
assets/favicon.svg  Icono
```

## Cambiar la rutina

Edita `js/routine.js`. Cada ejercicio tiene:

```js
{ fig: 'jalon', name: 'Jalón al pecho', tip: '...', muscles: ['Dorsal'], sets: '4 × 10-12', rest: '90 s' }
```

- `fig` es una clave de `js/figures.js`. Las disponibles: `jalon, remo, inclinado, pressab, prensa, extension, curl, martillo, frances, polea, militar, laterales, incl2, pred, tras, press, aperturas, remoalto, dominadas, rumano, femoral, gemelos`.
- Añade `nuevo: true` para marcarlo como recién añadido.
- Si cambias el orden de los ejercicios de un día, lo marcado y los kilos de ese día se desplazan (se guardan por posición).
