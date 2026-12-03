# Design System: Forge (Rutina v3)

## 1. Ambiente

App de entreno que se usa entre series, con una mano. Modo **Operate**: lo primero es apuntar rápido; la identidad vive en los detalles (discos de día como discos de pesas, figuras que hacen una repetición, acento lima).

- **Densidad 6/10:** tarjetas de ejercicio de 92 px en móvil; caben 5 o 6 sin scroll.
- **Variación 3/10:** estructura de app conocida (pestañas abajo en móvil, barra lateral en escritorio). Nada de inventar controles.
- **Movimiento 3/10:** solo para estado y continuidad (hoja que sube, botón que se hunde, fila que se tiñe al guardar).

**Tema:** claro y oscuro. Por defecto sigue al sistema; en Ajustes se fija con `data-theme` en `<html>`. `public/theme-boot.js` lo aplica antes de pintar.

## 1b. Marca

- **Nombre:** «Forge», en minúsculas en el logotipo (Cabinet Grotesk 800, tracking `-0.04em`).
- **Símbolo:** barra en el color del texto, tres discos que crecen de izquierda a derecha en `--plate-r`, `--plate-b` y `--plate-y`, y un punto `--accent` al final (`src/ui/Brand.tsx`). Favicon: el símbolo sobre baldosa oscura.
- **Entrada animada** (`src/ui/Intro.tsx`, Motion): la barra se dibuja (420 ms), los discos suben con un muelle suave escalonado 90 ms, aparece el punto y entra «forge» letra a letra; sale con un fundido de 320 ms a los 1,65 s. Un toque o una tecla la saltan; con `prefers-reduced-motion` no existe.

## 2. Paleta y roles

Tokens con `light-dark(claro, oscuro)` en `src/styles/tokens.css`.

| Token | Rol |
|---|---|
| `--bg`, `--bg-2` | Fondo de la página y de la barra lateral |
| `--surface`, `--surface-2`, `--surface-3` | Tarjetas, campos y piezas internas, etiquetas |
| `--stroke`, `--stroke-2` | Bordes de 1 px de tarjetas y de controles |
| `--text`, `--muted`, `--faint` | Texto principal, secundario y etiquetas / sugerencias |
| `--accent` `#C8F169` | **Único acento** como relleno: día activo, serie guardada, check, mejora |
| `--accent-ink` | El acento como texto o foco (oscuro en claro para cumplir contraste) |
| `--accent-soft`, `--accent-line` | Fila guardada, ejercicio completo, sesión en curso |
| `--danger-ink`, `--down-ink` | Borrar y empeorar |
| `--plate-r/b/y` | Color del día (Lunes coral, Martes azul, Miércoles ámbar): disco, baldosa de la figura y brillo de fondo |
| `.person-<color>` → `--person`, `--person-ink` | Color de cada persona (12 clásicos, `src/domain/colors.ts`): relleno del avatar y nombre |

Nunca `#000` ni `#FFF` puros. Nada de degradados morados ni brillos de neón.

## 3. Tipografía

Alojadas en `public/fonts/`. Escala fija en rem (`--t-xs` 13 px … `--t-3xl` 44 px), razón ≈1,2.

- **Satoshi 400/500/700:** toda la interfaz. Mínimo 13 px solo en metadatos; texto de lectura 14-16 px.
- **JetBrains Mono:** solo números (kg, reps, objetivos, contadores, volumen), con cifras tabulares.
- **Cabinet Grotesk 800:** solo títulos de pantalla (nombre del día, Historial, Ajustes), título de la ficha y del resumen. Tracking `-0.03em`.

## 4. Componentes

- **Radios:** tarjetas 20 px, piezas internas 14 px, filas de series 16 px, botones y chips en píldora, discos en círculo.
- **Estructura:** barra superior con marca y selector de persona (móvil y tableta); pestañas inferiores Entreno · Progreso · Historial · Ajustes (< 1024 px); barra lateral de 248 px (≥ 1024 px). Solo las barras fijas llevan `backdrop-filter`.
- **Semana:** tira de 7 días (lunes a domingo) con letra, número, tipo (rutina con su color, «Libre» en `--plate-g` o «—») y marca: hecho (check), bloqueado (candado) o `hechos/total`. Hoy seleccionado, en lima; los pasados, atenuados. El estado del día dice «Bloqueado» o «Próximamente» cuando no es hoy.
- **Tarjeta de ejercicio:** enlace completo. Figura en baldosa teñida del día, nombre, variante y objetivo, «Última vez», y a la derecha `2/4` con marcas o un check lima al completar.
- **Ficha del ejercicio:** `<dialog>` modal; hoja inferior en móvil, panel derecho de 480 px en escritorio. Variante como radios en píldora, «Última vez», tabla de series, añadir calentamiento o serie, anterior y siguiente.
- **Fila de serie:** etiqueta de tipo (**C** con contorno = calentamiento; número relleno = efectiva; pulsar alterna), kg y reps con −/+ (los botones se ocultan por debajo de 420 px: el teclado numérico es más rápido) y check. Guardada: fondo lima tenue opaco y check lima; deslizar a la izquierda la borra (umbral de 96 px o gesto rápido, fondo rojo «Borrar» detrás, con deshacer). Sugerencia sin tocar: valores en `--faint`.
- **Progreso:** mapa de músculos (silueta en `--surface-3`, músculos con contorno fino) con una escala de un solo tono verde-lima en 4 niveles (`--mz-0..3`, luminosidad monótona; en oscuro, pasos propios que se aclaran). El color nunca va solo: etiqueta accesible por músculo, panel con cifras y lista de todos los músculos. Gráfica de 8 semanas: barras con remate redondeado de 4 px, 2 px de separación, franja del objetivo discontinua y la semana actual en el paso más intenso; descripción para lectores de pantalla y tooltip al pasar o tocar.
- **Avisos:** toast oscuro abajo con «Deshacer» durante 6 s (se para con la pestaña oculta). Todo borrado se deshace o se confirma.
- **Iconos:** Phosphor bold (`src/ui/Icon.tsx`). Nunca emojis.

## 5. Maquetación

- Contenido de 760 px como máximo; margen lateral 16 px (32 px desde 720 px).
- Sin scroll horizontal; áreas táctiles mínimas de 44 px.

## 6. Movimiento

- Curvas: `--ease-out` `cubic-bezier(.23,1,.32,1)` para respuestas; `--ease-drawer` `cubic-bezier(.32,.72,0,1)` para la hoja.
- Hoja: 240 ms con `@starting-style`. Botones: `scale(.97)` al pulsar, 160 ms. Colores: 160 ms.
- Sin entrada escalonada al cambiar de día ni animación en steppers o navegación (se repiten decenas de veces por sesión).
- **Figuras** (SMIL, `src/domain/figures-data.js`): una repetición de 3,2 s, solo si están en pantalla, con desfase por tarjeta; al completar el ejercicio vuelven a la postura inicial y se paran.
- `prefers-reduced-motion: reduce` quita transiciones, animaciones y el movimiento de las figuras.

## 7. Prohibido

- Emojis, guiones largos, Inter, serifas.
- Etiquetas encima de los títulos (kickers).
- Lima como color de texto: usar `--accent-ink`.
- Más de un acento; colores de día fuera de su sitio.
- `transition: all`; animar tamaño o posición del diseño.
- Desenfoque en elementos que hacen scroll.
- Estilos o scripts en línea en el HTML (los bloquea la CSP).
