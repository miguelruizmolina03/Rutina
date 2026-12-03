import { describe, expect, it } from 'vitest';
import { DAYS, defaultVariant, getDay, getExercise, getVariant } from './catalog';
import { FIGURE_KEYS, figureSvg } from './figures';
import { allFigureKeys } from './figures-data.js';

const exercises = DAYS.flatMap(d => d.exercises);

describe('catálogo', () => {
  it('ids de día, ejercicio y variante son únicos', () => {
    const dayIds = DAYS.map(d => d.id);
    expect(new Set(dayIds).size).toBe(dayIds.length);
    const exIds = exercises.map(e => e.id);
    expect(new Set(exIds).size).toBe(exIds.length);
    for (const ex of exercises) {
      const vIds = ex.variants.map(v => v.id);
      expect(new Set(vIds).size, ex.id).toBe(vIds.length);
      for (const id of vIds) expect(id.startsWith(`${ex.id}.`), id).toBe(true);
    }
  });

  it('cada ejercicio tiene al menos una variante y su fig existe', () => {
    for (const ex of exercises) {
      expect(ex.variants.length, ex.id).toBeGreaterThan(0);
      for (const v of ex.variants) {
        expect(FIGURE_KEYS).toContain(v.fig);
        expect(figureSvg(v.fig)).toMatch(/^<svg/);
      }
    }
  });

  it('los objetivos son numéricos coherentes', () => {
    for (const { id, target } of exercises) {
      expect(target.sets, id).toBeGreaterThanOrEqual(1);
      expect(target.repsMin, id).toBeLessThanOrEqual(target.repsMax);
      expect(target.restSec, id).toBeGreaterThan(0);
    }
  });

  it('mantiene los 18 ejercicios de la v2 en el mismo orden', () => {
    expect(DAYS.map(d => d.id)).toEqual(['lunes', 'martes', 'miercoles']);
    expect(exercises.map(e => e.name)).toEqual([
      'Jalón al pecho', 'Remo bajo en polea', 'Press inclinado', 'Press en máquina abierto', 'Prensa de piernas', 'Extensión de cuádriceps',
      'Curl inclinado con mancuernas', 'Curl en banco predicador', 'Extensión tras nuca', 'Extensión de tríceps en polea', 'Press militar', 'Elevaciones laterales',
      'Press en máquina', 'Aperturas', 'Remo para espalda alta', 'Dominadas', 'Curl femoral', 'Elevación de gemelos',
    ]);
  });

  it('busca días, ejercicios y variantes', () => {
    expect(getDay('martes')?.name).toBe('Martes');
    expect(getExercise('dominadas')?.target).toEqual({ sets: 4, repsMin: 6, repsMax: 10, restSec: 120 });
    expect(getVariant('dominadas', 'dominadas.asistida')?.name).toBe('Asistidas en máquina');
    expect(getVariant('dominadas', 'jalon-pecho.ancho')).toBeUndefined();
    const jalon = getExercise('jalon-pecho');
    expect(jalon && defaultVariant(jalon).id).toBe('jalon-pecho.ancho');
  });

  it('cada variante de un mismo ejercicio tiene su propia figura', () => {
    for (const ex of exercises) {
      const figs = ex.variants.map(v => v.fig);
      expect(new Set(figs).size, ex.id).toBe(figs.length);
    }
  });

  it('todas las figuras declaradas existen en los dibujos', () => {
    expect([...allFigureKeys].sort()).toEqual([...FIGURE_KEYS].sort());
  });
});
