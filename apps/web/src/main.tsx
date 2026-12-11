import bundleJson from '@clg/content/bundle.json';
import { systemClock } from '@clg/core';
import { createBrowserRunner } from '@clg/runner/browser';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import { AppProviders } from './app/AppProviders.tsx';
import { parseBundle } from './content/load-bundle.ts';
import { exposeDebugHandle } from './debug-handle.ts';
import { LocalSaves, openLocalStorage } from './state/local-saves.ts';
import { createGameStore } from './state/store.ts';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/frames.css';
import './app/shell.css';

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('index.html has no #root element');
const root = createRoot(rootElement);

const parsed = parseBundle(bundleJson);
if (!parsed.ok) {
  // Nothing can run without content; say how to fix it and start nothing else.
  root.render(
    <StrictMode>
      <main className="app">
        <section className="page">
          <h1>C언어 비급서</h1>
          <p role="alert">{parsed.error}</p>
        </section>
      </main>
    </StrictMode>,
  );
} else {
  // Made once for the page, outside React, so StrictMode's double mount cannot make a second runner
  // or store. The runner's workers start with CompilerProvider's first health check.
  const runner = createBrowserRunner();
  const storage = openLocalStorage(window);
  const store = createGameStore({ bundle: parsed.bundle, clock: systemClock, saves: new LocalSaves(storage, window) });
  exposeDebugHandle({ runner, store });

  root.render(
    <StrictMode>
      <AppProviders store={store} runner={runner} prefsStorage={storage}>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}
