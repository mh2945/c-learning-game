import type { CodeRunner } from '@clg/core';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CompilerProvider } from '../runner/CompilerProvider.tsx';
import { GameProvider } from '../state/GameProvider.tsx';
import { loadPrefs, savePrefs, type Prefs } from '../state/prefs.ts';
import type { GameStore } from '../state/store.ts';

type PrefsApi = [Prefs, (prefs: Prefs) => void];

const PrefsContext = createContext<PrefsApi | null>(null);

function PrefsProvider({ storage, children }: { storage: Storage; children: ReactNode }) {
  const [prefs, setPrefsState] = useState(() => loadPrefs(storage));

  const setPrefs = useCallback(
    (next: Prefs) => {
      setPrefsState(next);
      savePrefs(storage, next);
    },
    [storage],
  );

  // The editor font tokens key off this attribute (tokens.css).
  useEffect(() => {
    document.documentElement.setAttribute('data-editor', String(prefs.editorFontPx));
  }, [prefs.editorFontPx]);

  const api = useMemo<PrefsApi>(() => [prefs, setPrefs], [prefs, setPrefs]);
  return <PrefsContext value={api}>{children}</PrefsContext>;
}

/** This device's display preferences and their setter (which also stores them). */
export function usePrefs(): [Prefs, (prefs: Prefs) => void] {
  const api = useContext(PrefsContext);
  if (api === null) throw new Error('usePrefs must be used inside AppProviders');
  return api;
}

export function AppProviders({
  store,
  runner,
  prefsStorage,
  children,
}: {
  store: GameStore;
  runner: CodeRunner;
  prefsStorage: Storage;
  children: ReactNode;
}) {
  return (
    <GameProvider store={store}>
      <CompilerProvider runner={runner}>
        <PrefsProvider storage={prefsStorage}>{children}</PrefsProvider>
      </CompilerProvider>
    </GameProvider>
  );
}
