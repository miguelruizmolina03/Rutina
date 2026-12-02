# Design System: Rutina 3 días

## 1. Ambiente

App de entreno moderna, oscura y cuidada, en la línea de las apps de gestión que usamos (fondo con luz ambiental, tarjetas de cristal, chips y un acento lima). Se abre en el móvil entre series: un día a la vista, tarjetas grandes, marcar y apuntar kilos con un toque.

- **Densidad 4/10** (equilibrada, con aire): tarjetas con mucho padding, nada apretado.
- **Variación 5/10** (desplazada): rejilla de tarjetas + panel lateral en escritorio, barra flotante inferior en móvil.
- **Movimiento 5/10** (CSS fluido): entrada escalonada de tarjetas al cambiar de día, fundido del brillo ambiental, respuesta táctil al marcar.

Estilo base: `high-end-visual-design`, arquetipo *Ethereal Glass* adaptado a verde bosque, con tarjetas de doble borde suave.

**Tema:** claro y oscuro. Por defecto sigue al sistema. El botón redondo de la barra superior, junto a las personas, muestra el tema aplicado (sol en claro, luna en oscuro) y al pulsarlo cambia al otro; la elección se fija con `data-theme` en `<html>` y se guarda en `localStorage`. Un script en `<head>` lo aplica antes de pintar. Toda la página cambia a la vez; ninguna sección se invierte.

## 2. Paleta y roles

Tokens con `light-dark(claro, oscuro)` en `css/styles.css`.

| Token | Claro | Oscuro | Rol |
|---|---|---|---|
| `--bg` | `#EBF0E8` | `#0A100E` | Fondo base (salvia pálido / casi negro verdoso) |
| `--card` | `rgba(255,255,255,.66)` | `rgba(255,255,255,.045)` | Relleno de tarjetas |
| `--glass-2` | `rgba(20,44,30,.05)` | `rgba(255,255,255,.075)` | Controles, chips, filas activas |
| `--stroke` | `rgba(20,44,30,.10)` | `rgba(255,255,255,.08)` | Borde de 1 px de tarjetas |
| `--stroke-2` | `rgba(20,44,30,.18)` | `rgba(255,255,255,.16)` | Borde de controles |
| `--text` | `#13201A` | `#EEF2EC` | Texto principal |
| `--muted` | `#4D5C53` | `#A3AFA7` | Texto secundario |
| `--faint` | `#5F6D64` | `#808D85` | Etiquetas pequeñas |
| `--accent` | `#C8F169` | `#C8F169` | **Único acento** como relleno: activo, hecho, chips de día |
| `--accent-ink` | `#3F6B0C` | `#C8F169` | El mismo acento como texto, icono o foco (en claro se oscurece para cumplir contraste) |
| `--on-accent` | `#10180F` | `#10180F` | Texto sobre lima |

**Color de día** (identidad del día, no acento): Lunes coral `#FF7B6B`, Martes azul `#6E9BFF`, Miércoles ámbar `#F4C95D`. Solo en el disco del día, el material de la figura y el brillo ambiental de fondo.

Nunca `#000` ni `#FFF` puros. Nada de degradados morados ni brillos de neón.

## 3. Tipografía

Alojadas en `assets/fonts/`.

- **Display: Cabinet Grotesk 800/700.** Títulos de día y de ejercicio. Tracking `-0.02em`, `line-height: 1`. Caja normal, nunca todo mayúsculas.
- **Texto: Satoshi 400/500/700.** Interfaz, consejos, botones. Mínimo 14 px.
- **Datos: JetBrains Mono 500.** Series, descansos y kilos, dentro de chips (como los crotales de la referencia). Cifras tabulares.

## 4. Componentes

- **Radios (regla fija):** tarjetas 24 px, piezas internas (figura, campos) 16 px, botones, chips y navegación en píldora completa. Discos de día, círculos.
- **Barra superior:** píldora flotante con cristal (`backdrop-filter`, único elemento con desenfoque junto a la barra inferior). Marca a la izquierda, selector de persona con avatar a la derecha.
- **Chips de día:** píldoras con disco de color + nombre + contador. La activa, rellena en lima.
- **Tarjeta de ejercicio:** cristal, borde 1 px, brillo interior arriba. Figura sobre baldosa teñida del color del día, nombre, consejo, chips (series, descanso en mono; músculos en Satoshi), y pie con campo de kilos y botón «Marcar / Hecho».
- **Botón Hecho:** píldora. Sin marcar: cristal con borde. Marcada: lima con texto oscuro e icono de check. La tarjeta pasa a borde lima tenue.
- **Aviso «Nuevo»:** tarjeta de aviso encima de la rejilla cuando el día trae un ejercicio nuevo.
- **Panel lateral:** personas (nombres editables y total semanal), semana (un renglón por día con marcas de progreso), nota de entreno y «Desmarcar semana».
- **Iconos:** Phosphor bold, un solo grosor. Nunca emojis.

## 5. Maquetación

- Contenedor 1200 px centrado.
- **≥ 1024 px:** columna principal + panel lateral de 340 px fijo al hacer scroll. Ejercicios en 2 columnas.
- **< 1024 px:** una columna; el panel va después de los ejercicios.
- **< 720 px:** barra inferior flotante con los 3 días; los chips de día se ocultan.
- Sin scroll horizontal; áreas táctiles mínimas de 44 px.

## 6. Movimiento

- Curva `cubic-bezier(.32,.72,0,1)`, 240-600 ms. Solo `transform`, `opacity` y colores.
- Cambio de día: las tarjetas entran escalonadas (subida de 12 px + fundido, 50 ms entre cada una) y el brillo de fondo funde al color del día.
- Botones: `scale(.97)` al pulsar.
- **Figuras de ejercicio animadas** (SMIL dentro del SVG, `js/figures.js`): cada una pasa de la postura A a la B y vuelve, como una repetición controlada de 3,2 s (sube, aguanta, baja). Solo se mueven las que están en pantalla, cada tarjeta con un desfase de 0,45 s; al marcar el ejercicio como hecho vuelven a la postura A y se paran.
- `prefers-reduced-motion: reduce` desactiva todas las animaciones y transiciones; las figuras se quedan quietas en la postura A.

## 7. Prohibido

- Emojis, guiones largos, Inter, serifas, secciones con el tema invertido.
- Lima (`--accent`) como color de texto: usar `--accent-ink`.
- Más de un acento; colores de día fuera de su sitio.
- `transition: all`; animar tamaño o posición.
- Desenfoque en elementos que hacen scroll.
- Etiquetas en mayúsculas espaciadas encima de cada título.
- Librerías externas: la web es estática y sin dependencias.
