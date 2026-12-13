import { describe, expect, it, vi } from 'vitest';
import { BOOK_KEY, LocalSaves, PREFS_KEY, SAVE_KEY, backupKeyAt, openLocalStorage } from './local-saves.ts';

function blockedStorage(): Storage {
  const fail = (): never => {
    throw new DOMException('blocked', 'SecurityError');
  };
  return { length: 0, key: fail, getItem: fail, setItem: fail, removeItem: fail, clear: fail };
}

describe('LocalSaves', () => {
  it('uses fixed keys, and a backup key named for the time the unreadable save was found', () => {
    expect([SAVE_KEY, PREFS_KEY, BOOK_KEY]).toEqual(['clg:save', 'clg:prefs', 'clg:book']);
    expect(backupKeyAt(new Date('2026-12-06T09:00:00.000Z'))).toBe('clg:save:unreadable:2026-12-06T09:00:00.000Z');
  });

  it('round-trips the save through localStorage', () => {
    const saves = new LocalSaves(localStorage, window);
    expect(saves.load()).toBeNull();
    saves.save('{"a":1}');
    expect(localStorage.getItem(SAVE_KEY)).toBe('{"a":1}');
    expect(saves.load()).toBe('{"a":1}');
    expect(saves.available).toBe(true);
  });

  it('backs up under the key it is given without touching the save', () => {
    const saves = new LocalSaves(localStorage, window);
    const key = backupKeyAt(new Date('2026-12-06T09:00:00.000Z'));
    saves.save('new');
    saves.backup(key, '{x');
    expect(localStorage.getItem(key)).toBe('{x');
    expect(localStorage.getItem(SAVE_KEY)).toBe('new');
  });

  it('never writes a backup over a different one', () => {
    const saves = new LocalSaves(localStorage, window);
    const key = backupKeyAt(new Date('2026-12-06T09:00:00.000Z'));
    saves.backup(key, '{x');
    saves.backup(key, '{x'); // the same backup again (a retry) is fine
    expect(() => saves.backup(key, '{y')).toThrow();
    expect(localStorage.getItem(key)).toBe('{x');
  });

  it('keeps the open book beside the save, and does without where the storage is blocked', () => {
    const saves = new LocalSaves(localStorage, window);
    expect(saves.loadBook()).toBeNull();
    saves.keepBook('cpp');
    expect(saves.loadBook()).toBe('cpp');
    expect(saves.load()).toBeNull();
    const blocked = new LocalSaves(blockedStorage(), window);
    expect(() => blocked.keepBook('cpp')).not.toThrow();
    expect(blocked.loadBook()).toBeNull();
  });

  it('reports storage events for the save key only', () => {
    const saves = new LocalSaves(localStorage, window);
    const listener = vi.fn();
    const stop = saves.onExternalChange(listener);
    window.dispatchEvent(new StorageEvent('storage', { key: PREFS_KEY }));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(listener).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key: SAVE_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    window.dispatchEvent(new StorageEvent('storage', { key: SAVE_KEY }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('loads nothing and turns unavailable when reading throws', () => {
    const saves = new LocalSaves(blockedStorage(), window);
    expect(saves.available).toBe(true);
    expect(saves.load()).toBeNull();
    expect(saves.available).toBe(false);
  });

  it('lets a failed write throw for the store to handle', () => {
    const saves = new LocalSaves(blockedStorage(), window);
    expect(() => saves.save('x')).toThrow(DOMException);
  });
});

describe('openLocalStorage', () => {
  it('returns the window storage when it can be reached', () => {
    expect(openLocalStorage(window)).toBe(window.localStorage);
  });

  it('stands in a storage that always fails when the getter itself throws', () => {
    const win = {
      get localStorage(): Storage {
        throw new DOMException('blocked', 'SecurityError');
      },
    };
    const storage = openLocalStorage(win);
    expect(() => storage.getItem(SAVE_KEY)).toThrow('blocked');
    expect(() => storage.setItem(SAVE_KEY, 'x')).toThrow('blocked');
    const saves = new LocalSaves(storage, window);
    expect(saves.load()).toBeNull();
    expect(saves.available).toBe(false);
  });
});
