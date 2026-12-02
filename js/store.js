/* Estado guardado en el navegador (localStorage), separado por persona.
   Forma: { names: [a, b], active: 0|1, day: 'lunes', theme: 'auto|light|dark', people: [{ done: {clave: true}, kg: {clave: '40'} }, {...}] }
   La clave de cada ejercicio es `${idDelDia}${índice}`, igual que en la versión anterior. */
window.Rutina = window.Rutina || {};

(function () {
  const KEY = 'rutina:v2';
  const LEGACY_KEY = 'rutina3';

  const blank = () => ({
    names: ['Persona 1', 'Persona 2'],
    active: 0,
    day: '',
    theme: 'auto',
    people: [{ done: {}, kg: {} }, { done: {}, kg: {} }]
  });

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function load() {
    const saved = read(KEY);
    const state = blank();
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.names)) state.names = [0, 1].map(i => String(saved.names[i] || state.names[i]).slice(0, 24));
      if (saved.active === 1) state.active = 1;
      if (typeof saved.day === 'string') state.day = saved.day;
      if (saved.theme === 'light' || saved.theme === 'dark') state.theme = saved.theme;
      if (Array.isArray(saved.people)) {
        state.people = [0, 1].map(i => ({
          done: Object.assign({}, saved.people[i] && saved.people[i].done),
          kg: Object.assign({}, saved.people[i] && saved.people[i].kg)
        }));
      }
      return state;
    }
    // Primera vez con la versión nueva: lo marcado antes pasa a la persona 1.
    const legacy = read(LEGACY_KEY);
    if (legacy && typeof legacy === 'object') {
      Object.keys(legacy).forEach(k => { if (legacy[k]) state.people[0].done[k] = true; });
    }
    return state;
  }

  const state = load();
  let warned = false;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      if (!warned && Rutina.onSaveError) { warned = true; Rutina.onSaveError(); }
    }
  }

  const me = () => state.people[state.active];

  Rutina.store = {
    get active() { return state.active; },
    names: () => state.names.slice(),
    setActive(i) { state.active = i === 1 ? 1 : 0; save(); },
    get day() { return state.day; },
    setDay(id) { state.day = id; save(); },
    get theme() { return state.theme; },
    setTheme(t) { state.theme = t === 'light' || t === 'dark' ? t : 'auto'; save(); },
    isDoneBy: (i, k) => !!state.people[i].done[k],
    setName(i, name) {
      const clean = String(name).trim().slice(0, 24);
      state.names[i] = clean || `Persona ${i + 1}`;
      save();
    },
    isDone: k => !!me().done[k],
    toggleDone(k) {
      const d = me().done;
      if (d[k]) delete d[k]; else d[k] = true;
      save();
      return !!d[k];
    },
    kg: k => me().kg[k] || '',
    setKg(k, value) {
      const v = String(value).trim();
      if (v) me().kg[k] = v; else delete me().kg[k];
      save();
    },
    clearDone(prefix) {
      const d = me().done;
      Object.keys(d).forEach(k => { if (!prefix || k.startsWith(prefix)) delete d[k]; });
      save();
    }
  };
})();
