/* Temporizador de descanso. Opcional: solo arranca si la persona lo ha encendido en Ajustes.
   Guarda la hora de fin (no un contador), así sigue bien aunque la pantalla se apague o el móvil vaya lento. */

export interface RestState {
  /** Hora (ms) a la que acaba el descanso; null si no hay ninguno en marcha. */
  endsAt: number | null;
  /** Duración total, para la barra de avance. */
  total: number;
  /** Acaba de terminar: se enseña «¡Listo!» un momento. */
  done: boolean;
}

const IDLE: RestState = { endsAt: null, total: 0, done: false };
const DONE_MS = 5000;
const MAX_SEC = 15 * 60;

let state: RestState = IDLE;
let endTimer: number | undefined;
let doneTimer: number | undefined;
let audio: AudioContext | null = null;
let clock = () => Date.now();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(fn => fn());

function set(next: RestState) {
  state = next;
  emit();
}

/** Pitido corto sin archivos de audio. Necesita un AudioContext creado con un toque (lo hace startRest). */
function beep() {
  if (!audio) return;
  try {
    const t = audio.currentTime;
    for (const [at, freq] of [[0, 880], [0.22, 880], [0.44, 1320]] as const) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + at);
      gain.gain.exponentialRampToValueAtTime(0.35, t + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.18);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + at);
      osc.stop(t + at + 0.2);
    }
  } catch { /* sin sonido: no pasa nada */ }
}

function finish() {
  window.clearTimeout(endTimer);
  if (state.endsAt === null) return;
  set({ endsAt: null, total: state.total, done: true });
  try { navigator.vibrate?.([200, 100, 200, 100, 400]); } catch { /* sin vibración */ }
  beep();
  window.clearTimeout(doneTimer);
  doneTimer = window.setTimeout(() => set(IDLE), DONE_MS);
}

function schedule() {
  window.clearTimeout(endTimer);
  if (state.endsAt === null) return;
  endTimer = window.setTimeout(finish, Math.max(0, state.endsAt - clock()));
}

function unlockAudio() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    if (audio.state === 'suspended') void audio.resume();
  } catch { audio = null; }
}

/** Empieza (o reinicia) un descanso de `sec` segundos. Se llama al guardar una serie, dentro del toque. */
export function startRest(sec: number) {
  const total = Math.max(5, Math.min(MAX_SEC, Math.round(sec)));
  window.clearTimeout(doneTimer);
  unlockAudio();
  set({ endsAt: clock() + total * 1000, total, done: false });
  schedule();
}

/** Suma o resta segundos al descanso en marcha. Si se queda en nada, termina. */
export function addRest(sec: number) {
  if (state.endsAt === null) return;
  const left = Math.min(MAX_SEC * 1000, state.endsAt - clock() + sec * 1000);
  if (left <= 0) { skipRest(); return; }
  set({ ...state, endsAt: clock() + left, total: Math.max(state.total + (sec > 0 ? sec : 0), Math.ceil(left / 1000)) });
  schedule();
}

/** Corta el descanso sin avisar. */
export function skipRest() {
  window.clearTimeout(endTimer);
  window.clearTimeout(doneTimer);
  set(IDLE);
}

/** Segundos que quedan (redondeando hacia arriba). */
export const restLeft = (s: RestState, now: number) => (s.endsAt === null ? 0 : Math.max(0, Math.ceil((s.endsAt - now) / 1000)));

export const restStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
  getSnapshot: () => state,
};

// Al volver a la pestaña, el temporizador puede haber acabado mientras estaba oculta.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.endsAt !== null && state.endsAt <= clock()) finish();
  });
}

/** Solo para tests. */
export function resetRestForTests(now?: () => number) {
  skipRest();
  clock = now ?? (() => Date.now());
}
