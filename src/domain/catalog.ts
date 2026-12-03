/* La rutina. Para cambiar ejercicios, series, descansos o variantes, edita solo este archivo.
   Los ids son estables: las series guardadas apuntan a ellos, así que no los cambies una vez usados
   (cambiar nombres, orden o consejos sí es seguro). */
import type { DayPlan, Exercise, FigureKey, Target, Variant } from './types';

const t = (sets: number, repsMin: number, repsMax: number, restSec: number): Target => ({ sets, repsMin, repsMax, restSec });
const v = (exId: string, fig: FigureKey, list: Array<[slug: string, name: string, fig?: FigureKey]>): Variant[] =>
  list.map(([slug, name, f]) => ({ id: `${exId}.${slug}`, name, fig: f ?? fig }));

export const DAYS: DayPlan[] = [
  {
    id: 'lunes', name: 'Lunes', plate: 'r', focus: 'Espalda, pecho y pierna', weekday: 1,
    exercises: [
      { id: 'jalon-pecho', name: 'Jalón al pecho', tip: 'Baja la barra a la parte alta del pecho, sin balancearte.', muscles: ['Dorsal', 'Bíceps'], target: t(4, 10, 12, 90),
        variants: v('jalon-pecho', 'jalon', [['ancho', 'Agarre ancho'], ['neutro', 'Agarre neutro estrecho', 'jalon-neutro'], ['supino', 'Agarre supino', 'jalon-supino']]) },
      { id: 'remo-bajo-polea', name: 'Remo bajo en polea', tip: 'Espalda recta, lleva el agarre al ombligo.', muscles: ['Dorsal', 'Romboides'], target: t(4, 10, 12, 90),
        variants: v('remo-bajo-polea', 'remo', [['triangulo', 'Triángulo (neutro)'], ['barra', 'Barra ancha', 'remo-barra']]) },
      { id: 'press-inclinado', name: 'Press inclinado', tip: 'Banco a 30°, baja controlado hasta el pecho.', muscles: ['Pecho alto', 'Hombro'], target: t(4, 8, 10, 120),
        variants: v('press-inclinado', 'inclinado', [['mancuernas', 'Mancuernas'], ['barra', 'Barra', 'inclinado-barra'], ['smith', 'Máquina Smith', 'inclinado-smith']]) },
      { id: 'press-maquina-abierto', name: 'Press en máquina abierto', tip: 'Agarre ancho, codos a unos 60° del torso.', muscles: ['Pecho'], target: t(3, 10, 12, 90),
        variants: v('press-maquina-abierto', 'pressab', [['maquina', 'Máquina']]) },
      { id: 'prensa', name: 'Prensa de piernas', tip: 'No bloquees las rodillas arriba.', muscles: ['Cuádriceps', 'Glúteo'], target: t(4, 10, 12, 120),
        variants: v('prensa', 'prensa', [['45', 'Prensa 45°'], ['haka', 'Haka', 'prensa-haka'], ['rotatoria', 'Trayectoria rotatoria', 'prensa-rotatoria']]) },
      { id: 'extension-cuadriceps', name: 'Extensión de cuádriceps', tip: 'Aguanta 1 segundo arriba.', muscles: ['Cuádriceps'], target: t(3, 12, 15, 60),
        variants: v('extension-cuadriceps', 'extension', [['bilateral', 'Bilateral'], ['unilateral', 'Unilateral', 'extension-uni']]) },
    ],
  },
  {
    id: 'martes', name: 'Martes', plate: 'b', focus: 'Brazos y hombros', weekday: 2,
    exercises: [
      { id: 'curl-inclinado', name: 'Curl inclinado con mancuernas', tip: 'Banco a 45-60°, brazos colgando por detrás del torso; estira bien abajo.', muscles: ['Bíceps (cabeza larga)'], target: t(3, 10, 12, 60),
        variants: v('curl-inclinado', 'incl2', [['mancuernas', 'Mancuernas']]) },
      { id: 'curl-predicador', name: 'Curl en banco predicador', tip: 'Axila pegada al pupitre, baja hasta casi estirar el brazo.', muscles: ['Bíceps (cabeza corta)', 'Braquial'], target: t(3, 10, 12, 60),
        variants: v('curl-predicador', 'pred', [['barra-z', 'Barra Z'], ['mancuerna', 'Mancuerna', 'pred-mancuerna'], ['maquina', 'Máquina', 'pred-maquina']]) },
      { id: 'extension-tras-nuca', name: 'Extensión tras nuca', tip: 'Codos hacia arriba; estira bien por detrás de la cabeza.', muscles: ['Tríceps (cabeza larga)'], target: t(3, 10, 12, 60),
        variants: v('extension-tras-nuca', 'tras', [['cuerda', 'Polea con cuerda'], ['mancuerna', 'Mancuerna', 'tras-mancuerna']]) },
      { id: 'extension-triceps-polea', name: 'Extensión de tríceps en polea', tip: 'Codos pegados al cuerpo; con cuerda, abre las manos al final.', muscles: ['Tríceps'], target: t(3, 12, 15, 60),
        variants: v('extension-triceps-polea', 'polea', [['cuerda', 'Cuerda'], ['barra', 'Barra', 'polea-barra']]) },
      { id: 'press-militar', name: 'Press militar', tip: 'Sentado, sin arquear la zona lumbar.', muscles: ['Hombro'], target: t(4, 8, 10, 90),
        variants: v('press-militar', 'militar', [['mancuernas', 'Mancuernas'], ['maquina', 'Máquina', 'militar-maquina'], ['barra', 'Barra', 'militar-barra']]) },
      { id: 'elevaciones-laterales', name: 'Elevaciones laterales', tip: 'Sube hasta la altura de los hombros, codos un poco flexionados.', muscles: ['Hombro lateral'], target: t(4, 12, 15, 60),
        variants: v('elevaciones-laterales', 'laterales', [['mancuernas', 'Mancuernas'], ['polea', 'Polea', 'laterales-polea']]) },
    ],
  },
  {
    id: 'miercoles', name: 'Miércoles', plate: 'y', focus: 'Pecho, espalda y pierna', weekday: 3,
    exercises: [
      { id: 'press-maquina', name: 'Press en máquina', tip: 'Agarre cerrado, empuja sin despegar la espalda.', muscles: ['Pecho', 'Tríceps'], target: t(4, 8, 10, 120),
        variants: v('press-maquina', 'press', [['maquina', 'Máquina']]) },
      { id: 'aperturas', name: 'Aperturas', tip: 'Codos algo flexionados, aprieta al cerrar.', muscles: ['Pecho'], target: t(3, 12, 15, 60),
        variants: v('aperturas', 'aperturas', [['contractora', 'Contractora'], ['polea', 'Polea', 'aperturas-polea'], ['mancuernas', 'Mancuernas', 'aperturas-mancuernas']]) },
      { id: 'remo-espalda-alta', name: 'Remo para espalda alta', tip: 'Agarre ancho, codos abiertos hacia fuera.', muscles: ['Romboides', 'Trapecio', 'Deltoides post.'], target: t(4, 10, 12, 90),
        variants: v('remo-espalda-alta', 'remoalto', [['maquina', 'Máquina'], ['polea', 'Polea', 'remoalto-polea']]) },
      { id: 'dominadas', name: 'Dominadas', tip: 'Baja hasta estirar los brazos y sube hasta pasar la barbilla de la barra.', muscles: ['Dorsal', 'Bíceps'], target: t(4, 6, 10, 120), isNew: true,
        variants: v('dominadas', 'dominadas', [['libres', 'Libres'], ['asistida', 'Asistidas en máquina', 'dominadas-asistida'], ['banda', 'Con banda', 'dominadas-banda'], ['jalon-neutro', 'Jalón neutro estrecho', 'jalon-neutro']]) },
      { id: 'curl-femoral', name: 'Curl femoral', tip: 'Cadera pegada al banco y baja controlado.', muscles: ['Isquios'], target: t(4, 10, 12, 90),
        variants: v('curl-femoral', 'femoral', [['tumbado', 'Tumbado'], ['sentado', 'Sentado', 'femoral-sentado']]) },
      { id: 'gemelos', name: 'Elevación de gemelos', tip: 'Rango completo: estira abajo y aguanta arriba.', muscles: ['Gemelos'], target: t(4, 12, 15, 60),
        variants: v('gemelos', 'gemelos', [['de-pie', 'De pie'], ['sentado', 'Sentado', 'gemelos-sentado'], ['prensa', 'En prensa', 'gemelos-prensa']]) },
    ],
  },
];

const exerciseIndex = new Map<string, Exercise>(DAYS.flatMap(d => d.exercises.map(e => [e.id, e] as const)));

export const getDay = (id: string): DayPlan | undefined => DAYS.find(d => d.id === id);
export const getExercise = (id: string): Exercise | undefined => exerciseIndex.get(id);
export const getVariant = (exerciseId: string, variantId: string): Variant | undefined =>
  getExercise(exerciseId)?.variants.find(x => x.id === variantId);
export const defaultVariant = (ex: Exercise): Variant => {
  const first = ex.variants[0];
  if (!first) throw new Error(`El ejercicio ${ex.id} no tiene variantes`);
  return first;
};
/** Día al que pertenece un ejercicio. */
export const dayOfExercise = (exerciseId: string): DayPlan | undefined =>
  DAYS.find(d => d.exercises.some(e => e.id === exerciseId));
