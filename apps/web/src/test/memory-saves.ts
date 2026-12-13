import type { SaveBackend } from '../state/local-saves.ts';

/** An in-memory save slot for tests. `raw` is what is stored; set `available` before creating a store. */
export class MemorySaves implements SaveBackend {
  raw: string | null;
  available = true;
  readonly backups: { key: string; raw: string }[] = [];
  bookId: string | null = null;
  #failNext: Error | null = null;
  readonly #listeners = new Set<() => void>();

  constructor(raw: string | null = null) {
    this.raw = raw;
  }

  load(): string | null {
    return this.raw;
  }

  save(raw: string): void {
    const err = this.#failNext;
    if (err !== null) {
      this.#failNext = null;
      throw err;
    }
    this.raw = raw;
  }

  backup(key: string, raw: string): void {
    this.backups.push({ key, raw });
  }

  loadBook(): string | null {
    return this.bookId;
  }

  keepBook(bookId: string): void {
    this.bookId = bookId;
  }

  onExternalChange(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** The next `save` throws `err` and stores nothing. */
  failNextSave(err: Error): void {
    this.#failNext = err;
  }

  /** As if another tab wrote the save. */
  emitExternalChange(): void {
    for (const listener of [...this.#listeners]) listener();
  }
}
