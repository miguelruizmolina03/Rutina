/* Modelo de datos de la v3. Es el mismo que tendrá la BBDD en la fase 2 (profiles, sessions, set_logs). */

export type FigureKey =
  | 'jalon' | 'remo' | 'inclinado' | 'pressab' | 'prensa' | 'extension' | 'curl' | 'martillo'
  | 'frances' | 'polea' | 'militar' | 'laterales' | 'incl2' | 'pred' | 'tras' | 'press'
  | 'aperturas' | 'remoalto' | 'dominadas' | 'rumano' | 'femoral' | 'gemelos'
  // Variantes
  | 'jalon-neutro' | 'jalon-supino' | 'remo-barra' | 'inclinado-barra' | 'inclinado-smith' | 'prensa-haka' | 'prensa-rotatoria'
  | 'extension-uni' | 'pred-mancuerna' | 'pred-maquina' | 'tras-mancuerna' | 'polea-barra' | 'militar-maquina'
  | 'militar-barra' | 'laterales-polea' | 'aperturas-polea' | 'aperturas-mancuernas' | 'remoalto-polea'
  | 'dominadas-asistida' | 'dominadas-banda' | 'femoral-sentado' | 'gemelos-sentado' | 'gemelos-prensa';

/** Calentamiento o efectiva. Las de calentamiento no cuentan para completar ni para el volumen. */
export type SetType = 'warmup' | 'working';

/** Color de día: r (lunes), b (martes), y (miércoles), g (libre). */
export type Plate = 'r' | 'b' | 'y' | 'g';

export interface Variant {
  id: string;
  name: string;
  fig: FigureKey;
}

export interface Target {
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
}

export interface Exercise {
  id: string;
  name: string;
  tip: string;
  muscles: string[];
  target: Target;
  /** La primera es la de por defecto. Siempre al menos una. */
  variants: Variant[];
  isNew?: boolean;
}

export interface DayPlan {
  id: string;
  name: string;
  plate: Plate;
  focus: string;
  /** Día de la semana sugerido: 1 = lunes … 7 = domingo. */
  weekday: number;
  exercises: Exercise[];
}

import type { ProfileColor } from './colors';
import type { FrameId } from './frames';
import type { ReactionKind } from './reactions';

export type { ProfileColor };

export interface Profile {
  id: string;
  name: string;
  color: ProfileColor;
  /** Foto recortada y comprimida (data:image/webp|jpeg|png;base64,…). Sin ella se ve la inicial. */
  photo?: string;
  /** Marco alrededor de la foto (solo si lo ha desbloqueado). */
  frame?: FrameId;
}

export interface Session {
  id: string;
  profileId: string;
  dayId: string;
  /** Fecha local YYYY-MM-DD. */
  date: string;
  startedAt: string;
  finishedAt: string | null;
  source: 'app' | 'legacy';
}

export interface SetLog {
  id: string;
  sessionId: string;
  exerciseId: string;
  variantId: string;
  order: number;
  type: SetType;
  kg: number | null;
  reps: number | null;
  createdAt: string;
  updatedAt: string;
}

export type Theme = 'auto' | 'light' | 'dark';

/** Reacción de una persona a una sesión de otra. */
export interface Reaction {
  id: string;
  sessionId: string;
  /** Quién reacciona. */
  profileId: string;
  kind: ReactionKind;
  createdAt: string;
}

export interface AppData {
  schemaVersion: 3;
  profiles: Profile[];
  activeProfileId: string;
  theme: Theme;
  sessions: Session[];
  sets: SetLog[];
  /** Reacciones a sesiones (solo con la nube). */
  reactions: Reaction[];
  /** Temporizador de descanso al guardar una serie. De este dispositivo, no se sincroniza. */
  restTimer?: boolean;
}

/** Fila de la tabla de series antes de guardarla. */
export interface SetDraft {
  type: SetType;
  kg: number | null;
  reps: number | null;
}
