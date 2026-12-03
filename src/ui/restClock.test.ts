import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addRest, resetRestForTests, restLeft, restStore, skipRest, startRest } from './restClock';

describe('temporizador de descanso', () => {
  let now = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    now = 1_000_000;
    resetRestForTests(() => now);
  });
  afterEach(() => { vi.useRealTimers(); resetRestForTests(); });

  const advance = (ms: number) => { now += ms; vi.advanceTimersByTime(ms); };

  it('cuenta hacia atrás, avisa (vibra) al acabar y luego se quita solo', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    startRest(90);
    expect(restLeft(restStore.getSnapshot(), now)).toBe(90);
    advance(30_000);
    expect(restLeft(restStore.getSnapshot(), now)).toBe(60);
    advance(60_000);
    expect(restStore.getSnapshot()).toMatchObject({ endsAt: null, done: true });
    expect(vibrate).toHaveBeenCalled();
    advance(6000);
    expect(restStore.getSnapshot()).toMatchObject({ endsAt: null, done: false });
  });

  it('±15 s y saltar', () => {
    startRest(60);
    addRest(15);
    expect(restLeft(restStore.getSnapshot(), now)).toBe(75);
    addRest(-15);
    addRest(-15);
    expect(restLeft(restStore.getSnapshot(), now)).toBe(45);
    addRest(-60);
    expect(restStore.getSnapshot()).toMatchObject({ endsAt: null, done: false });
    startRest(60);
    skipRest();
    expect(restStore.getSnapshot().endsAt).toBeNull();
  });
});
