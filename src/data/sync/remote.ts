/* Lo que la sincronización necesita del servidor. Supabase lo implementa en supabaseRemote.ts;
   las pruebas usan uno en memoria. */
import type { RowOf, Table } from './rows';

export interface CloudUser { id: string; email: string }
export interface CloudSpace { id: string; joinCode: string }

export type CloudErrorKind = 'network' | 'auth' | 'credentials' | 'not-found' | 'server';

export class CloudError extends Error {
  readonly kind: CloudErrorKind;
  constructor(kind: CloudErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export interface Remote {
  /** Sesión guardada en este navegador (sin red). */
  currentUser(): Promise<CloudUser | null>;
  /** Avisa cuando la sesión se cierra fuera de la app (caduca u otra pestaña). */
  onSignedOut(fn: () => void): () => void;
  signIn(email: string, password: string): Promise<CloudUser>;
  signOut(): Promise<void>;
  /** Envía el email para poner una contraseña nueva. No revela si la cuenta existe. */
  requestPasswordReset(email: string, redirectTo: string): Promise<void>;
  /** Canjea el código del enlace del email por una sesión (solo en el navegador que lo pidió). */
  recoverWithCode(code: string): Promise<CloudUser>;
  /** Cambia la contraseña de la sesión actual. */
  updatePassword(password: string): Promise<void>;
  mySpace(): Promise<CloudSpace | null>;
  createSpace(): Promise<CloudSpace>;
  joinSpace(code: string): Promise<CloudSpace>;
  /** Filas del espacio cambiadas después de `since` (todas si es null), sin validar. */
  pull(spaceId: string, table: Table, since: string | null): Promise<unknown[]>;
  /** Crea o actualiza filas (los borrados llevan deleted_at). */
  push<T extends Table>(spaceId: string, table: T, rows: RowOf[T][]): Promise<void>;
}
