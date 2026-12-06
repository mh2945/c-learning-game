import type { SaveStore } from '@clg/core';

export const SAVE_KEY = 'clg:save';
/** Where an unreadable save goes before anything overwrites it. */
export const SAVE_BACKUP_KEY = 'clg:save:unreadable';
export const PREFS_KEY = 'clg:prefs';

export interface SaveBackend extends SaveStore {
  /** False once reading the storage has failed: the store then never tries to write. */
  readonly available: boolean;
  backup(raw: string): void;
  /** Called when another tab writes the save. Returns an unsubscribe function. */
  onExternalChange(listener: () => void): () => void;
}

/** The save slot in localStorage. `save` and `backup` throw (quota, blocked storage); the store handles it. */
export class LocalSaves implements SaveBackend {
  readonly #storage: Storage;
  readonly #win: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  #available = true;

  constructor(storage: Storage, win: Pick<Window, 'addEventListener' | 'removeEventListener'>) {
    this.#storage = storage;
    this.#win = win;
  }

  get available(): boolean {
    return this.#available;
  }

  load(): string | null {
    try {
      return this.#storage.getItem(SAVE_KEY);
    } catch {
      this.#available = false;
      return null;
    }
  }

  save(raw: string): void {
    this.#storage.setItem(SAVE_KEY, raw);
  }

  backup(raw: string): void {
    this.#storage.setItem(SAVE_BACKUP_KEY, raw);
  }

  onExternalChange(listener: () => void): () => void {
    // The storage event fires only in the other tabs of the same origin, never in the writer.
    const onStorage = (event: StorageEvent): void => {
      if (event.key === SAVE_KEY) listener();
    };
    this.#win.addEventListener('storage', onStorage);
    return () => this.#win.removeEventListener('storage', onStorage);
  }
}

/**
 * `win.localStorage`, or, when merely reading that property throws (a SecurityError when storage is
 * blocked), a stand-in whose every call throws the same error. The game then runs without saving
 * instead of failing to start.
 */
export function openLocalStorage(win: Pick<Window, 'localStorage'>): Storage {
  try {
    return win.localStorage;
  } catch (err) {
    const fail = (): never => {
      throw err;
    };
    return { length: 0, key: fail, getItem: fail, setItem: fail, removeItem: fail, clear: fail };
  }
}
