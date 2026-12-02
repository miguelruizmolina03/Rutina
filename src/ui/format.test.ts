import { describe, expect, it } from 'vitest';
import { fmtDuration, fmtKg, fmtRest, fmtSet, fmtTarget, fmtVolume } from './format';

describe('formatos', () => {
  it('kg con coma decimal', () => {
    expect(fmtKg(42.5)).toBe('42,5');
    expect(fmtKg(40)).toBe('40');
    expect(fmtKg(12.25)).toBe('12,25');
  });
  it('volumen con punto de miles', () => {
    expect(fmtVolume(4320)).toBe('4.320');
    expect(fmtVolume(12500)).toBe('12.500');
    expect(fmtVolume(850)).toBe('850');
  });
  it('series', () => {
    expect(fmtSet({ kg: 40, reps: 10 })).toBe('40 × 10');
    expect(fmtSet({ kg: 37.5, reps: null })).toBe('37,5 kg');
    expect(fmtSet({ kg: null, reps: 8 })).toBe('8 reps');
  });
  it('objetivo y descanso', () => {
    expect(fmtTarget({ sets: 4, repsMin: 10, repsMax: 12, restSec: 90 })).toBe('4 × 10-12');
    expect(fmtRest(90)).toBe('90 s');
    expect(fmtRest(150)).toBe('2 min 30 s');
    expect(fmtRest(120)).toBe('2 min');
    expect(fmtRest(60)).toBe('1 min');
    expect(fmtRest(45)).toBe('45 s');
  });
  it('duración', () => {
    expect(fmtDuration('2026-12-02T18:00:00Z', '2026-12-02T18:24:30Z')).toBe('25 min');
    expect(fmtDuration('2026-12-02T18:00:00Z', '2026-12-02T19:05:00Z')).toBe('1 h 05 min');
    expect(fmtDuration('2026-12-02T18:00:00Z', '2026-12-02T19:05:00Z', true)).toBe('1 h 05');
  });
});
