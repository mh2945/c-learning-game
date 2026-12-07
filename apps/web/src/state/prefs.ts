import { PREFS_KEY } from './local-saves.ts';

/** Per-device display preferences. They live outside the save, so importing a save leaves them alone. */
export interface Prefs {
  editorFontPx: 24 | 12;
}

export const DEFAULT_PREFS: Readonly<Prefs> = Object.freeze({ editorFontPx: 24 });

/** The stored preferences, or the defaults when they are missing, unreadable or unknown. */
export function loadPrefs(storage: Storage): Prefs {
  try {
    const raw = storage.getItem(PREFS_KEY);
    const data: unknown = raw === null ? null : JSON.parse(raw);
    if (typeof data === 'object' && data !== null && 'editorFontPx' in data) {
      const size = data.editorFontPx;
      if (size === 24 || size === 12) return { editorFontPx: size };
    }
  } catch {
    // Blocked storage or broken JSON: fall through to the defaults.
  }
  return { ...DEFAULT_PREFS };
}

/** Best effort: a failed write only means the choice is not remembered next time. */
export function savePrefs(storage: Storage, prefs: Prefs): void {
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Nothing to do; the preference still applies for this visit.
  }
}
