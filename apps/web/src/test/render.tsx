import { fixedClock, newSave, serializeSave, type Clock, type ContentBundle, type SaveData } from '@clg/core';
import { render } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { onTestFinished } from 'vitest';
import { AppProviders } from '../app/AppProviders.tsx';
import { createGameStore, type GameStore, type Screen } from '../state/store.ts';
import { FakeRunner } from './fake-runner.ts';
import { makeTestBundle } from './fixture-bundle.ts';
import { MemorySaves } from './memory-saves.ts';

export const TEST_NOW = '2026-12-06T09:00:00';
export const TEST_PLAYER = '견습생';

export interface RenderAppOptions {
  /** The stored save. Omitted: a new save for `TEST_PLAYER` in the mudang faction (a save with none is asked to choose); `null`: no save at all. */
  save?: SaveData | null;
  /** Stored text, used as-is (wins over `save`), e.g. an unreadable save. */
  raw?: string;
  /** The fixed clock's local time. */
  now?: string;
  /** A clock the test moves itself (wins over `now`). */
  clock?: Clock;
  runner?: FakeRunner;
  screen?: Screen;
  /** The content. Omitted: `makeTestBundle()`. */
  bundle?: ContentBundle;
}

export interface RenderAppResult {
  store: GameStore;
  runner: FakeRunner;
  saves: MemorySaves;
  user: UserEvent;
}

/**
 * Renders `ui` inside `AppProviders` with a fixed clock, `makeTestBundle()` (unless `opts.bundle`), a
 * `MemorySaves` slot and a `FakeRunner` whose health is ok. Preferences go to jsdom's localStorage, which setup.ts clears.
 */
export function renderApp(ui: ReactElement, opts: RenderAppOptions = {}): RenderAppResult {
  const clock = opts.clock ?? fixedClock(opts.now ?? TEST_NOW);
  const save = opts.save === undefined ? newSave(TEST_PLAYER, 'mudang', clock) : opts.save;
  const saves = new MemorySaves(opts.raw ?? (save === null ? null : serializeSave(save)));
  const runner = opts.runner ?? new FakeRunner();
  const store = createGameStore({ bundle: opts.bundle ?? makeTestBundle(), clock, saves });
  onTestFinished(() => store.dispose());
  if (opts.screen !== undefined) store.go(opts.screen);
  const user = userEvent.setup();
  render(
    <AppProviders store={store} runner={runner} prefsStorage={localStorage}>
      {ui}
    </AppProviders>,
  );
  return { store, runner, saves, user };
}
