/* Datos de la rutina. Para cambiar ejercicios, series o descansos, edita solo este archivo.
   Cada ejercicio: figura (clave de js/figures.js), nombre, consejo, músculos, series, descanso y,
   opcionalmente, nuevo: true para marcarlo como recién añadido. */
window.Rutina = window.Rutina || {};

Rutina.days = [
  {
    id: 'lunes', name: 'Lunes', plate: 'r', focus: 'Espalda, pecho y pierna',
    exercises: [
      { fig: 'jalon', name: 'Jalón al pecho', tip: 'Agarre ancho, baja la barra a la parte alta del pecho.', muscles: ['Dorsal', 'Bíceps'], sets: '4 × 10-12', rest: '90 s' },
      { fig: 'remo', name: 'Remo bajo en polea', tip: 'Espalda recta, lleva el agarre al ombligo.', muscles: ['Dorsal', 'Romboides'], sets: '4 × 10-12', rest: '90 s' },
      { fig: 'inclinado', name: 'Press inclinado con mancuernas', tip: 'Banco a 30°, baja controlado hasta el pecho.', muscles: ['Pecho alto', 'Hombro'], sets: '4 × 8-10', rest: '2 min' },
      { fig: 'pressab', name: 'Press en máquina abierto', tip: 'Agarre ancho, codos a unos 60° del torso.', muscles: ['Pecho'], sets: '3 × 10-12', rest: '90 s' },
      { fig: 'prensa', name: 'Prensa de piernas', tip: 'No bloquees las rodillas arriba.', muscles: ['Cuádriceps', 'Glúteo'], sets: '4 × 10-12', rest: '2 min' },
      { fig: 'extension', name: 'Extensión de cuádriceps', tip: 'Aguanta 1 segundo arriba.', muscles: ['Cuádriceps'], sets: '3 × 12-15', rest: '60 s' }
    ]
  },
  {
    id: 'martes', name: 'Martes', plate: 'b', focus: 'Brazos y hombros',
    exercises: [
      { fig: 'incl2', name: 'Curl inclinado con mancuernas', tip: 'Banco a 45-60°, brazos colgando por detrás del torso; estira bien abajo.', muscles: ['Bíceps (cabeza larga)'], sets: '3 × 10-12', rest: '60 s' },
      { fig: 'pred', name: 'Curl en banco predicador', tip: 'Axila pegada al pupitre, baja hasta casi estirar el brazo.', muscles: ['Bíceps (cabeza corta)', 'Braquial'], sets: '3 × 10-12', rest: '60 s' },
      { fig: 'tras', name: 'Extensión tras nuca en polea con cuerda', tip: 'De espaldas a la polea, codos hacia arriba; estira bien por detrás de la cabeza.', muscles: ['Tríceps (cabeza larga)'], sets: '3 × 10-12', rest: '60 s' },
      { fig: 'polea', name: 'Extensión de tríceps en polea', tip: 'Con cuerda, abre las manos al final.', muscles: ['Tríceps'], sets: '3 × 12-15', rest: '60 s' },
      { fig: 'militar', name: 'Press militar con mancuernas', tip: 'Sentado, sin arquear la zona lumbar.', muscles: ['Hombro'], sets: '4 × 8-10', rest: '90 s' },
      { fig: 'laterales', name: 'Elevaciones laterales', tip: 'Sube hasta la altura de los hombros, codos un poco flexionados.', muscles: ['Hombro lateral'], sets: '4 × 12-15', rest: '60 s' }
    ]
  },
  {
    id: 'miercoles', name: 'Miércoles', plate: 'y', focus: 'Pecho, espalda y pierna',
    exercises: [
      { fig: 'press', name: 'Press en máquina', tip: 'Agarre cerrado, empuja sin despegar la espalda.', muscles: ['Pecho', 'Tríceps'], sets: '4 × 8-10', rest: '2 min' },
      { fig: 'aperturas', name: 'Aperturas (contractora)', tip: 'Codos algo flexionados, aprieta al cerrar.', muscles: ['Pecho'], sets: '3 × 12-15', rest: '60 s' },
      { fig: 'remoalto', name: 'Remo para espalda alta', tip: 'Agarre ancho, codos abiertos hacia fuera.', muscles: ['Romboides', 'Trapecio', 'Deltoides post.'], sets: '4 × 10-12', rest: '90 s' },
      { fig: 'dominadas', name: 'Dominadas', tip: 'Asistidas si hace falta. Alternativa: jalón con agarre neutro estrecho.', muscles: ['Dorsal', 'Bíceps'], sets: '4 × 6-10', rest: '2 min', nuevo: true },
      { fig: 'femoral', name: 'Curl femoral', tip: 'Tumbado o sentado en máquina; cadera pegada al banco y baja controlado.', muscles: ['Isquios'], sets: '4 × 10-12', rest: '90 s' },
      { fig: 'gemelos', name: 'Elevación de gemelos', tip: 'Rango completo: estira abajo y aguanta arriba.', muscles: ['Gemelos'], sets: '4 × 12-15', rest: '60 s' }
    ]
  }
];
