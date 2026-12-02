# Rutina: producto

## Usuarios

Dos personas que entrenan juntas en el gimnasio con la misma rutina de 3 días. Usan la app en el móvil, con una mano, entre series: abrir, apuntar el peso y las repeticiones, y seguir. A veces comparten un móvil y cambian de persona.

## Trabajo que resuelve

- Saber qué toca hoy y qué se hizo la última vez con cada ejercicio y variante.
- Apuntar cada serie (calentamiento o efectiva, kg y reps) con el menor número de toques.
- Ver la evolución: historial de sesiones ahora; dashboard con gráficas en la fase 3.

## Decisiones

- Web estática en GitHub Pages (gratis), Vite + React + TypeScript.
- Datos en el navegador hasta la fase 2; luego Supabase con Row Level Security y login con email y contraseña.
- Las variantes son parte de cada serie: el historial se compara por ejercicio **y** variante.
- Nada se borra sin poder deshacer o confirmar.

## Plataforma

`web` (móvil primero; escritorio con barra lateral).

## Restricciones

- Sin backend propio; sin secretos en el repo.
- Español de España, sin emojis.
- Accesible: áreas táctiles de 44 px, teclado completo, `prefers-reduced-motion`.
