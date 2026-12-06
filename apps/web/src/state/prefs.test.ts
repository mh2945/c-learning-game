import { describe, expect, it } from 'vitest';
import { PREFS_KEY } from './local-saves.ts';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from './prefs.ts';

function throwingStorage(): Storage {
  const fail = (): never => {
    throw new DOMException('full', 'QuotaExceededError');
  };
  return { length: 0, key: fail, getItem: fail, setItem: fail, removeItem: fail, clear: fail };
}

describe('prefs', () => {
  it('defaults to the 24px editor', () => {
    expect(DEFAULT_PREFS).toEqual({ editorFontPx: 24 });
    expect(loadPrefs(localStorage)).toEqual({ editorFontPx: 24 });
  });

  it('falls back to the default for anything it does not recognise', () => {
    for (const raw of ['{"editorFontPx":13}', 'x', 'null', '[]', '{"editorFontPx":"12"}']) {
      localStorage.setItem(PREFS_KEY, raw);
      expect(loadPrefs(localStorage), raw).toEqual({ editorFontPx: 24 });
    }
  });

  it('reads back what it saved', () => {
    savePrefs(localStorage, { editorFontPx: 12 });
    expect(loadPrefs(localStorage)).toEqual({ editorFontPx: 12 });
  });

  it('never throws when storage fails', () => {
    expect(loadPrefs(throwingStorage())).toEqual({ editorFontPx: 24 });
    expect(() => savePrefs(throwingStorage(), { editorFontPx: 12 })).not.toThrow();
  });
});
