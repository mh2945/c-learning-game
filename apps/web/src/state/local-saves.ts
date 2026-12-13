import type { SaveStore } from '@clg/core';

export const SAVE_KEY = 'clg:save';
export const PREFS_KEY = 'clg:prefs';
export const BOOK_KEY = 'clg:book';

/**
 * Where an unreadable save found at `at` goes before anything overwrites it: a key of its own for each
 * one, so a second unreadable save never replaces the backup of the first.
 */
export function backupKeyAt(at: Date): string {
  return `clg:save:unreadable:${at.toISOString()}`;
}

export interface SaveBackend extends SaveStore {
  /** False once reading the storage has failed: the store then never tries to write. */
  readonly available: boolean;
  /** Keeps `raw` under `key`. Throws rather than replace a different backup already there. */
  backup(key: string, raw: string): void;
  /** The book opened last, or null. It is kept beside the save: losing it only means starting at the latest book. */
  loadBook(): string | null;
  /** Best effort, as it can always be done without. */
  keepBook(bookId: string): void;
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

  backup(key: string, raw: string): void {
    const kept = this.#storage.getItem(key);
    if (kept !== null && kept !== raw) throw new Error(`${key} already holds another backup`);
    this.#storage.setItem(key, raw);
  }

  loadBook(): string | null {
    try {
      return this.#storage.getItem(BOOK_KEY);
    } catch {
      return null;
    }
  }

  keepBook(bookId: string): void {
    try {
      this.#storage.setItem(BOOK_KEY, bookId);
    } catch {
      // Blocked or full: the next visit starts at the latest book.
    }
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
