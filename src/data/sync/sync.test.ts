import { describe, expect, it } from 'vitest';
import { addSession, addSet, baseData, P1, P2 } from '../../domain/fixtures';
import type { AppData } from '../../domain/types';
import { diffData } from './diff';
import { applyRemote, joinWithCloud, liveData, localOnly } from './merge';
import { emptyBatch, parseRemoteRows, profileRow, sessionRow, setRow, toProfile, toSet, type RemoteBatch } from './rows';

const NOW = '2026-12-02T12:00:00.000Z';
const pg = (iso: string) => iso.replace('Z', '+00:00');

function sample(): AppData {
  const d = baseData();
  const s = addSession(d, { id: 'sA', dayId: 'lunes', date: '2026-12-01' });
  addSet(d, s, 'jalon-pecho', 'jalon-pecho.ancho', 'working', 40, 10);
  return d;
}

/** Lo que devolvería Supabase para estos datos. */
function asRemote(d: AppData, at = '2026-12-02T10:00:00.000Z'): RemoteBatch {
  const b = emptyBatch();
  b.profiles = d.profiles.map((p, i) => ({ ...profileRow(p, i), server_updated_at: at }));
  b.sessions = d.sessions.map(s => ({ ...sessionRow(s), server_updated_at: at }));
  b.set_logs = d.sets.map(x => ({ ...setRow(x), server_updated_at: at }));
  return b;
}

describe('filas', () => {
  it('la foto de perfil va y vuelve; sin foto no aparece la clave', () => {
    const photo = 'data:image/jpeg;base64,/9j/4AAQ';
    const withPhoto = { id: P1, name: 'Ana', color: 'violet' as const, photo };
    const raw = { ...profileRow(withPhoto, 0), server_updated_at: pg(NOW), space_id: 'x' };
    const { rows } = parseRemoteRows('profiles', [raw]);
    expect(toProfile(rows[0]!)).toEqual(withPhoto);
    const plain = parseRemoteRows('profiles', [{ ...raw, photo: null }]).rows[0]!;
    expect(toProfile(plain)).toEqual({ id: P1, name: 'Ana', color: 'violet' });
    const odd = parseRemoteRows('profiles', [{ ...raw, color: 'gold', photo: 'data:text/html;base64,PGI+' }]);
    expect(odd.rejected).toBe(0);
    expect(toProfile(odd.rows[0]!)).toEqual({ id: P1, name: 'Ana', color: 'lime' });
  });

  it('quitar la foto sube photo: null', () => {
    const prev = sample();
    prev.profiles[0] = { ...prev.profiles[0]!, photo: 'data:image/png;base64,iVBO' };
    const next = { ...prev, profiles: [{ id: prev.profiles[0]!.id, name: prev.profiles[0]!.name, color: prev.profiles[0]!.color }, prev.profiles[1]!] };
    const changes = diffData(prev, next, NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]!.row).toMatchObject({ id: P1, photo: null, deleted_at: null });
  });

  it('ida y vuelta por el formato de Postgres sin cambios fantasma', () => {
    const set = sample().sets[0]!;
    const raw = { ...setRow(set), kg: '40.00', created_at: pg(set.createdAt), updated_at: pg(set.updatedAt), server_updated_at: pg(NOW), space_id: 'x' };
    const { rows, rejected } = parseRemoteRows('set_logs', [raw]);
    expect(rejected).toBe(0);
    expect(toSet(rows[0]!)).toEqual(set);
  });

  it('descarta filas que no validan', () => {
    const set = setRow(sample().sets[0]!);
    const { rows, rejected } = parseRemoteRows('set_logs', [{ ...set, kg: 40.1, server_updated_at: NOW }, { ...set, server_updated_at: NOW }]);
    expect(rows).toHaveLength(1);
    expect(rejected).toBe(1);
  });
});

describe('diffData', () => {
  it('sin cambios no sube nada', () => {
    const d = sample();
    expect(diffData(d, d, NOW)).toEqual([]);
    expect(diffData(d, { ...d, theme: 'dark', activeProfileId: P2 }, NOW)).toEqual([]);
  });

  it('sube lo nuevo, lo modificado y marca lo borrado', () => {
    const prev = sample();
    const set = prev.sets[0]!;
    const next: AppData = {
      ...prev,
      profiles: prev.profiles.map(p => (p.id === P2 ? { ...p, name: 'Lu' } : p)),
      sets: [{ ...set, id: 'nuevo', order: 1 }],
    };
    const changes = diffData(prev, next, NOW);
    expect(changes).toContainEqual({ table: 'profiles', row: expect.objectContaining({ id: P2, name: 'Lu', position: 1, deleted_at: null }) });
    expect(changes).toContainEqual({ table: 'set_logs', row: expect.objectContaining({ id: 'nuevo', deleted_at: null }) });
    expect(changes).toContainEqual({ table: 'set_logs', row: expect.objectContaining({ id: set.id, deleted_at: NOW }) });
    expect(changes).toHaveLength(3);
  });

  it('un objeto nuevo con los mismos valores no cuenta como cambio', () => {
    const prev = sample();
    const next = { ...prev, sets: prev.sets.map(x => ({ ...x })) };
    expect(diffData(prev, next, NOW)).toEqual([]);
  });

  it('cambiar el orden de las personas sube su posición', () => {
    const prev = sample();
    const next = { ...prev, profiles: [...prev.profiles].reverse() };
    expect(diffData(prev, next, NOW).map(c => c.row)).toEqual([
      expect.objectContaining({ id: P2, position: 0 }), expect.objectContaining({ id: P1, position: 1 }),
    ]);
  });
});

describe('applyRemote', () => {
  it('sin cambios devuelve el mismo objeto', () => {
    const d = sample();
    expect(applyRemote(d, asRemote(d), new Set())).toBe(d);
  });

  it('añade, modifica y borra lo que llega', () => {
    const local = sample();
    const cloud = structuredClone(local);
    const s = addSession(cloud, { id: 'sB', dayId: 'martes', date: '2026-12-02', profileId: P2 });
    addSet(cloud, s, 'press-militar', 'press-militar.mancuernas', 'working', 20, 8);
    cloud.sets[0]!.kg = 42.5;
    const batch = asRemote(cloud);
    const merged = applyRemote(local, batch, new Set());
    expect(merged.sessions.map(x => x.id)).toEqual(['sA', 'sB']);
    expect(merged.sets.map(x => x.kg)).toEqual([42.5, 20]);

    const gone = emptyBatch();
    gone.sessions = [{ ...sessionRow(s), deleted_at: NOW, server_updated_at: NOW }];
    const after = applyRemote(merged, gone, new Set());
    expect(after.sessions.map(x => x.id)).toEqual(['sA']);
    expect(after.sets).toHaveLength(1); // la serie de la sesión borrada se va con ella
  });

  it('respeta lo pendiente de subir de este móvil', () => {
    const local = sample();
    const cloud = structuredClone(local);
    cloud.sets[0]!.kg = 50;
    const merged = applyRemote(local, asRemote(cloud), new Set([`set_logs:${local.sets[0]!.id}`]));
    expect(merged.sets[0]!.kg).toBe(40);
  });

  it('ordena las personas por su posición en la nube', () => {
    const local = sample();
    const b = emptyBatch();
    b.profiles = [{ ...profileRow(local.profiles[0]!, 1), server_updated_at: NOW }, { ...profileRow(local.profiles[1]!, 0), server_updated_at: NOW }];
    expect(applyRemote(local, b, new Set()).profiles.map(p => p.id)).toEqual([P2, P1]);
  });
});

describe('primera unión', () => {
  it('cuenta lo que este móvil tiene y la nube no', () => {
    const local = sample();
    expect(localOnly(local, liveData(asRemote(local)))).toEqual({ sessions: 0, sets: 0 });
    expect(localOnly(local, liveData(emptyBatch()))).toEqual({ sessions: 1, sets: 1 });
  });

  it('junta emparejando personas por posición', () => {
    const cloud = baseData();
    cloud.profiles = [{ id: 'c1', name: 'Miguel', color: 'lime' }, { id: 'c2', name: 'Dani', color: 'sky' }];
    const cs = addSession(cloud, { id: 'sC', dayId: 'martes', date: '2026-11-30', profileId: 'c2' });
    addSet(cloud, cs, 'press-militar', 'press-militar.mancuernas', 'working', 20, 8);

    const local = sample();
    local.activeProfileId = P2;
    const joined = joinWithCloud(local, liveData(asRemote(cloud)), true);
    expect(joined.profiles.map(p => p.name)).toEqual(['Miguel', 'Dani']);
    expect(joined.activeProfileId).toBe('c2');
    expect(joined.sessions.map(s => [s.id, s.profileId])).toEqual([['sC', 'c2'], ['sA', 'c1']]);
    expect(joined.sets).toHaveLength(2);

    const cloudOnly = joinWithCloud(local, liveData(asRemote(cloud)), false);
    expect(cloudOnly.sessions.map(s => s.id)).toEqual(['sC']);
    expect(cloudOnly.activeProfileId).toBe('c2');
  });

  it('con la nube vacía se queda todo lo de este móvil', () => {
    const local = sample();
    expect(joinWithCloud(local, liveData(emptyBatch()), true)).toEqual(local);
  });
});
