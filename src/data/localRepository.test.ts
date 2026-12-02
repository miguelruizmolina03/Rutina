import { describe, expect, it } from 'vitest';
import { baseData } from '../domain/fixtures';
import { createLocalRepository, STORAGE_KEY } from './localRepository';

function memoryStorage(failWith?: string): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: k => map.get(k) ?? null,
    key: i => [...map.keys()][i] ?? null,
    removeItem: k => { map.delete(k); },
    setItem: (k, v) => {
      if (failWith) throw new DOMException('lleno', failWith);
      map.set(k, v);
    },
  };
}

describe('createLocalRepository', () => {
  it('sin nada guardado devuelve datos vacíos', () => {
    const { data, issue } = createLocalRepository(memoryStorage()).load();
    expect(data.profiles).toHaveLength(2);
    expect(data.sessions).toEqual([]);
    expect(issue).toBeNull();
  });

  it('migra rutina:v2 y lo guarda en v3 sin borrar v2', () => {
    const st = memoryStorage();
    st.setItem('rutina:v2', JSON.stringify({ names: ['Ana', 'Luis'], people: [{ kg: { lunes0: '40' } }, {}] }));
    const { data } = createLocalRepository(st).load();
    expect(data.sets[0]?.kg).toBe(40);
    expect(JSON.parse(st.getItem(STORAGE_KEY) ?? 'null')).toEqual(data);
    expect(st.getItem('rutina:v2')).not.toBeNull();
  });

  it('con v3 corrupto devuelve datos vacíos, avisa y guarda una copia de lo descartado', () => {
    const st = memoryStorage();
    st.setItem(STORAGE_KEY, '{"schemaVersion":3,"profiles":"mal"');
    const { data, issue } = createLocalRepository(st).load();
    expect(data.sessions).toEqual([]);
    expect(issue).toBe('corrupt');
    expect(st.getItem(`${STORAGE_KEY}:descartado`)).toBe('{"schemaVersion":3,"profiles":"mal"');
  });

  it('lee lo guardado', () => {
    const st = memoryStorage();
    const repo = createLocalRepository(st);
    const d = baseData();
    expect(repo.save(d)).toEqual({ ok: true });
    expect(createLocalRepository(st).load().data).toEqual(d);
  });

  it('save con cuota llena devuelve quota', () => {
    expect(createLocalRepository(memoryStorage('QuotaExceededError')).save(baseData())).toEqual({ ok: false, reason: 'quota' });
  });

  it('sin almacenamiento funciona en memoria y save devuelve unavailable', () => {
    const repo = createLocalRepository(null);
    expect(repo.load().data.profiles).toHaveLength(2);
    expect(repo.save(baseData())).toEqual({ ok: false, reason: 'unavailable' });
  });
});
