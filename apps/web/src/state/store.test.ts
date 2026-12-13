import {
  fixedClock,
  newSave,
  parseSave,
  serializeSave,
  type ActionResult,
  type Clock,
  type ContentBundle,
  type SaveData,
} from '@clg/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeBundleWithPrologues, makeTestBundle, makeTwoBookBundle } from '../test/fixture-bundle.ts';
import { MemorySaves } from '../test/memory-saves.ts';
import { setReducedMotion } from './save-actions.ts';
import { createGameStore, type GameStore } from './store.ts';

const T1 = '2026-12-06T09:00:00.000Z';
const T2 = '2026-12-06T09:05:00.000Z';
const clock = fixedClock(T1);
/** Where an unreadable save found at T1 is kept. */
const BACKUP_KEY = `clg:save:unreadable:${T1}`;

const stores: GameStore[] = [];

function setup(opts: { raw?: string | null; available?: boolean; clock?: Clock; bundle?: ContentBundle } = {}): {
  store: GameStore;
  saves: MemorySaves;
} {
  const saves = new MemorySaves(opts.raw ?? null);
  if (opts.available === false) saves.available = false;
  const store = createGameStore({ bundle: opts.bundle ?? makeTestBundle(), clock: opts.clock ?? clock, saves });
  stores.push(store);
  return { store, saves };
}

function saveWith(completedNodes: string[] = []): SaveData {
  const save = newSave('견습생', null, clock);
  return { ...save, progress: { ...save.progress, completedNodes } };
}

const stored = (saves: MemorySaves): unknown => (saves.raw === null ? null : JSON.parse(saves.raw));

const toggleMotion = (s: SaveData): SaveData =>
  setReducedMotion(s, s.settings.reducedMotion === 'on' ? 'off' : 'on');

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const store of stores.splice(0)) store.dispose();
});

describe('createGameStore: start', () => {
  it('starts on the title screen without a save', () => {
    const { store } = setup();
    expect(store.getState()).toEqual({
      save: null,
      screen: { name: 'title' },
      bookId: 'c',
      storedSaveError: null,
      unreadableBackupKey: null,
      staleTab: false,
      saveStatus: 'saved',
      levelUp: null,
    });
  });

  it('loads a stored save, still on the title screen', () => {
    const save = saveWith(['c01-lesson-a']);
    const { store } = setup({ raw: serializeSave(save) });
    expect(store.getState().save).toEqual(save);
    expect(store.getState().screen).toEqual({ name: 'title' });
  });

  it('keeps the reason a stored save could not be read', () => {
    const { store } = setup({ raw: 'not json' });
    expect(store.getState().save).toBeNull();
    expect(store.getState().storedSaveError).toBe('JSON 형식이 아닙니다');
  });

  it('reports storage it cannot use and never tries to write', () => {
    const { store, saves } = setup({ available: false });
    const write = vi.spyOn(saves, 'save');
    expect(store.getState().saveStatus).toBe('unavailable');
    store.newGame('견습생', null);
    vi.advanceTimersByTime(1000);
    store.flush();
    expect(write).not.toHaveBeenCalled();
    expect(store.getState().saveStatus).toBe('unavailable');
    expect(store.getState().save?.player.name).toBe('견습생');
  });

  it('gives actions the bundle and the clock time', () => {
    const { store } = setup();
    const ctx = store.context();
    expect(ctx.now.toISOString()).toBe(T1);
    expect(ctx.bundle.chapters.map((c) => c.id)).toEqual(['c01', 'c02']);
  });
});

describe('createGameStore: new game and autosave', () => {
  it('creates a save and writes it 300ms later', () => {
    const { store, saves } = setup();
    store.newGame('견습생', null);
    const save = store.getState().save;
    expect(save?.player.name).toBe('견습생');
    expect(store.getState().saveStatus).toBe('pending');
    vi.advanceTimersByTime(299);
    expect(saves.raw).toBeNull();
    vi.advanceTimersByTime(1);
    expect(saves.raw).not.toBeNull();
    expect(parseSave(saves.raw ?? '')).toEqual({ ok: true, save, migratedFrom: null });
    expect(store.getState().saveStatus).toBe('saved');
  });

  it('rejects a blank name with RangeError and changes nothing', () => {
    const { store, saves } = setup();
    const before = store.getState();
    expect(() => store.newGame('   ', null)).toThrow(RangeError);
    vi.advanceTimersByTime(1000);
    expect(store.getState()).toBe(before);
    expect(saves.raw).toBeNull();
  });

  it('stamps updatedAt on persist', () => {
    let now = T1;
    const movingClock: Clock = { now: () => new Date(now) };
    const { store, saves } = setup({ raw: serializeSave(newSave('견습생', null, movingClock)), clock: movingClock });
    now = T2;
    store.update((s) => setReducedMotion(s, 'on'));
    vi.advanceTimersByTime(300);
    expect(stored(saves)).toMatchObject({ updatedAt: T2, settings: { reducedMotion: 'on' } });
    expect(store.getState().save?.updatedAt).toBe(T1);
  });

  it('writes two changes within 300ms once, with the later one', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const write = vi.spyOn(saves, 'save');
    store.update((s) => setReducedMotion(s, 'on'));
    vi.advanceTimersByTime(100);
    store.update((s) => setReducedMotion(s, 'off'));
    vi.advanceTimersByTime(1000);
    expect(write).toHaveBeenCalledTimes(1);
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'off' } });
  });

  it('writes nothing when an update returns the same save', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const write = vi.spyOn(saves, 'save');
    const listener = vi.fn();
    store.subscribe(listener);
    const save = store.getState().save;
    expect(store.update((s) => s)).toBe(save);
    vi.advanceTimersByTime(1000);
    expect(write).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
    expect(store.getState().saveStatus).toBe('saved');
  });

  it('writes at once on flush() and on pagehide', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    store.update((s) => setReducedMotion(s, 'on'));
    store.flush();
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'on' } });
    store.update((s) => setReducedMotion(s, 'off'));
    window.dispatchEvent(new Event('pagehide'));
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'off' } });
    expect(store.getState().saveStatus).toBe('saved');
  });

  it('writes at once when the page is hidden, not when it shows again', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    store.update((s) => setReducedMotion(s, 'on'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'system' } });
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'on' } });
  });

  it('reports a failed write and keeps playing', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    saves.failNextSave(new DOMException('', 'QuotaExceededError'));
    store.update((s) => setReducedMotion(s, 'on'));
    vi.advanceTimersByTime(300);
    expect(store.getState().saveStatus).toBe('error');
    expect(store.getState().save?.settings.reducedMotion).toBe('on');
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'system' } });

    // The failure stays reported until a write succeeds, then the next change is written.
    store.update((s) => setReducedMotion(s, 'off'));
    expect(store.getState().saveStatus).toBe('error');
    vi.advanceTimersByTime(300);
    expect(store.getState().saveStatus).toBe('saved');
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'off' } });
  });

  it('stops autosaving when another tab writes the save', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const write = vi.spyOn(saves, 'save');
    store.go({ name: 'map' });
    store.update(toggleMotion);
    saves.emitExternalChange();
    expect(store.getState().staleTab).toBe(true);
    vi.advanceTimersByTime(1000);
    store.update(toggleMotion);
    store.flush();
    window.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(1000);
    expect(write).not.toHaveBeenCalled();
    // Play goes on in memory: system -> on -> off.
    expect(store.getState().save?.settings.reducedMotion).toBe('off');
  });

  it("takes the game over from another tab: that tab's save, on the map, and saving again", () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    store.go({ name: 'lesson', nodeId: 'c01-lesson-a' });
    store.update(toggleMotion);
    const theirs = saveWith(['c01-lesson-a']);
    saves.raw = serializeSave(theirs);
    saves.emitExternalChange();

    store.resumeHere();
    expect(store.getState()).toMatchObject({ staleTab: false, saveStatus: 'saved', levelUp: null, screen: { name: 'map' } });
    expect(store.getState().save).toEqual(theirs);
    store.update(toggleMotion);
    vi.advanceTimersByTime(300);
    expect(stored(saves)).toMatchObject({
      progress: { completedNodes: ['c01-lesson-a'] },
      settings: { reducedMotion: 'on' },
    });
  });

  it('does nothing on resumeHere while the tab is not stale', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    store.go({ name: 'map' });
    store.update(toggleMotion);
    const before = store.getState();
    store.resumeHere();
    expect(store.getState()).toBe(before);
  });

  it('goes to the title when the save it would take over cannot be read, and backs that save up first', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    store.go({ name: 'map' });
    saves.raw = '{x';
    saves.emitExternalChange();
    store.resumeHere();
    expect(store.getState()).toMatchObject({
      save: null,
      staleTab: false,
      screen: { name: 'title' },
      storedSaveError: 'JSON 형식이 아닙니다',
      unreadableBackupKey: BACKUP_KEY,
    });
    store.newGame('a', null);
    expect(saves.backups).toEqual([{ key: BACKUP_KEY, raw: '{x' }]);
  });

  it("shows another tab's save at once on the title screen, where nothing is being played", () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const theirs = saveWith(['c01-lesson-a']);
    saves.raw = serializeSave(theirs);
    saves.emitExternalChange();
    expect(store.getState().staleTab).toBe(false);
    expect(store.getState().save).toEqual(theirs);
    expect(store.getState().screen).toEqual({ name: 'title' });
  });
});

describe('createGameStore: unreadable stored save', () => {
  it('backs up an unreadable save before a new game', () => {
    const { store, saves } = setup({ raw: '{x' });
    expect(store.getState().storedSaveError).toBe('JSON 형식이 아닙니다');
    expect(store.getState().unreadableBackupKey).toBe(BACKUP_KEY);
    store.newGame('a', null);
    expect(saves.backups).toEqual([{ key: BACKUP_KEY, raw: '{x' }]);
    expect(saves.raw).toBe('{x');
    expect(store.getState().storedSaveError).toBeNull();
    vi.advanceTimersByTime(300);
    expect(stored(saves)).toMatchObject({ player: { name: 'a' } });

    store.newGame('b', null);
    vi.advanceTimersByTime(300);
    expect(saves.backups).toEqual([{ key: BACKUP_KEY, raw: '{x' }]);
  });

  it('backs up an unreadable save before an import', () => {
    const { store, saves } = setup({ raw: '{x' });
    const imported = saveWith(['c01-lesson-a']);
    store.replaceSave(imported);
    expect(saves.backups).toEqual([{ key: BACKUP_KEY, raw: '{x' }]);
    expect(store.getState().save).toBe(imported);
    expect(store.getState().storedSaveError).toBeNull();
    vi.advanceTimersByTime(300);
    expect(stored(saves)).toMatchObject({ progress: { completedNodes: ['c01-lesson-a'] } });
  });

  it('keeps each unreadable save under its own key, so a later one never replaces an earlier backup', () => {
    const first = setup({ raw: '{x' });
    first.store.newGame('a', null);
    const second = setup({ raw: '{y', clock: fixedClock(T2) });
    second.store.newGame('b', null);
    expect([...first.saves.backups, ...second.saves.backups]).toEqual([
      { key: BACKUP_KEY, raw: '{x' },
      { key: `clg:save:unreadable:${T2}`, raw: '{y' },
    ]);
    // The key stays known after the backup, for whoever needs to find it.
    expect(second.store.getState().unreadableBackupKey).toBe(`clg:save:unreadable:${T2}`);
  });

  it('backs up nothing when the new name is rejected', () => {
    const { store, saves } = setup({ raw: '{x' });
    expect(() => store.newGame('   ', null)).toThrow(RangeError);
    expect(saves.backups).toEqual([]);
    expect(store.getState().storedSaveError).toBe('JSON 형식이 아닙니다');
  });

  it('never overwrites an unreadable save it could not back up', () => {
    const { store, saves } = setup({ raw: '{x' });
    vi.spyOn(saves, 'backup').mockImplementation(() => {
      throw new DOMException('', 'QuotaExceededError');
    });
    store.newGame('a', null);
    vi.advanceTimersByTime(300);
    store.flush();
    expect(saves.raw).toBe('{x');
    expect(store.getState().saveStatus).toBe('error');
    expect(store.getState().save?.player.name).toBe('a');
  });

  it('replaces a readable save without a backup', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    store.replaceSave(saveWith(['c01-lesson-a']));
    vi.advanceTimersByTime(300);
    expect(saves.backups).toEqual([]);
  });
});

describe('createGameStore: navigation', () => {
  it('opens only nodes that are open or done, on the screen for their kind', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    expect(store.openNode('c01-quiz-a')).toBe(false);
    expect(store.getState().screen).toEqual({ name: 'title' });
    expect(store.openNode('c09-nope')).toBe(false);
    expect(store.openNode('c01-lesson-a')).toBe(true);
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
  });

  it('maps each node kind to its screen', () => {
    const done = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node'];
    const { store } = setup({ raw: serializeSave(saveWith(done)) });
    expect(store.openNode('c01-boss-node')).toBe(true);
    expect(store.getState().screen).toEqual({ name: 'battle', nodeId: 'c01-boss-node' });
    store.openNode('c01-quiz-a');
    expect(store.getState().screen).toEqual({ name: 'quiz', nodeId: 'c01-quiz-a' });
    store.openNode('c01-mission-a');
    expect(store.getState().screen).toEqual({ name: 'mission', nodeId: 'c01-mission-a' });
  });

  it('opens nothing without a save', () => {
    const { store } = setup();
    expect(store.openNode('c01-lesson-a')).toBe(false);
  });

  it('goes to any screen and tells subscribers', () => {
    const { store } = setup();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    store.go({ name: 'map' });
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    store.go({ name: 'review' });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('createGameStore: prologue', () => {
  const seen = (chapters: string[]): SaveData => {
    const save = saveWith();
    return { ...save, progress: { ...save.progress, seenPrologues: chapters } };
  };
  const withPrologues = (save: SaveData) => setup({ raw: serializeSave(save), bundle: makeBundleWithPrologues() });

  it('opens the chapter prologue before its first node', () => {
    const { store } = withPrologues(saveWith());
    expect(store.openNode('c01-lesson-a')).toBe(true);
    expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: 'c01', next: 'c01-lesson-a', replay: false });
    // A locked node still opens nothing, prologue or not.
    store.go({ name: 'map' });
    expect(store.openNode('c01-quiz-a')).toBe(false);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('opens the node directly once the prologue is seen', () => {
    const { store } = withPrologues(seen(['c01']));
    expect(store.openNode('c01-lesson-a')).toBe(true);
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
  });

  it('finishPrologue marks the chapter seen and goes on to the node', () => {
    const { store, saves } = withPrologues(saveWith());
    store.openNode('c01-lesson-a');
    store.finishPrologue();
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
    expect(store.getState().save?.progress.seenPrologues).toEqual(['c01']);
    vi.advanceTimersByTime(300);
    expect(parseSave(saves.raw ?? '')).toMatchObject({ ok: true, save: { progress: { seenPrologues: ['c01'] } } });
    // Seen now: the next node of the chapter opens directly.
    store.go({ name: 'map' });
    store.openNode('c01-lesson-a');
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
  });

  it('finishPrologue goes to the map when that is next', () => {
    const { store } = withPrologues(saveWith());
    store.openPrologue('c01', 'map', false);
    expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: 'c01', next: 'map', replay: false });
    store.finishPrologue();
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(store.getState().save?.progress.seenPrologues).toEqual(['c01']);
  });

  it('a replay changes nothing and returns to the map', () => {
    for (const before of [[], ['c01']]) {
      const { store, saves } = withPrologues(seen(before));
      const save = store.getState().save;
      const written = saves.raw;
      store.openPrologue('c01', 'map', true);
      expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: 'c01', next: 'map', replay: true });
      store.finishPrologue();
      expect(store.getState().screen).toEqual({ name: 'map' });
      expect(store.getState().save).toBe(save);
      vi.advanceTimersByTime(300);
      expect(saves.raw).toBe(written);
      expect(store.getState().saveStatus).toBe('saved');
    }
  });

  it('goes straight on when the chapter has no prologue', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    store.openPrologue('c01', 'map', false);
    expect(store.getState().screen).toEqual({ name: 'map' });
    store.openPrologue('c01', 'c01-lesson-a', false);
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
    expect(store.getState().save?.progress.seenPrologues).toEqual([]);
  });

  it('finishPrologue does nothing on any other screen', () => {
    const { store } = withPrologues(saveWith());
    const save = store.getState().save;
    store.go({ name: 'map' });
    store.finishPrologue();
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(store.getState().save).toBe(save);
  });
});

describe('createGameStore: actions', () => {
  const levelling = (save: SaveData): ActionResult => ({
    save: { ...save, player: { ...save.player, totalXp: 300 } },
    reward: { xp: 300, levelsGained: [2, 3], completed: [], titles: [], cosmetics: [] },
  });

  it('celebrates the highest new level until dismissed', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    const result = store.apply(levelling);
    expect(result?.reward.levelsGained).toEqual([2, 3]);
    expect(store.getState().levelUp).toBe(3);
    expect(store.getState().save?.player.totalXp).toBe(300);
    store.dismissLevelUp();
    expect(store.getState().levelUp).toBeNull();
  });

  it('holds a level reached under a hold back until the hold is released, writing the save at once', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const release = store.holdLevelUp();
    store.apply(levelling);
    expect(store.getState().save?.player.totalXp).toBe(300);
    expect(store.getState().levelUp).toBeNull();
    vi.advanceTimersByTime(300);
    expect((stored(saves) as SaveData).player.totalXp).toBe(300);

    const listener = vi.fn();
    store.subscribe(listener);
    release();
    expect(store.getState().levelUp).toBe(3);
    expect(listener).toHaveBeenCalledTimes(1);
    // A second call of the same release changes nothing.
    release();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('shows a held level only when the last hold is released', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    const first = store.holdLevelUp();
    const second = store.holdLevelUp();
    store.apply(levelling);
    first();
    first();
    expect(store.getState().levelUp).toBeNull();
    second();
    expect(store.getState().levelUp).toBe(3);
  });

  it('releases nothing when no level was reached under the hold', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    const release = store.holdLevelUp();
    const listener = vi.fn();
    store.subscribe(listener);
    release();
    expect(listener).not.toHaveBeenCalled();
    expect(store.getState().levelUp).toBeNull();
  });

  it('drops a held level when a new or imported save replaces the one it was reached in', () => {
    const { store } = setup({ raw: serializeSave(saveWith()) });
    const release = store.holdLevelUp();
    store.apply(levelling);
    store.replaceSave(saveWith());
    release();
    expect(store.getState().levelUp).toBeNull();
  });

  it('passes the save and context to an action and keeps an unchanged save unwritten', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    const write = vi.spyOn(saves, 'save');
    const before = store.getState().save;
    const result = store.apply((save, ctx) => {
      expect(save).toBe(before);
      expect(ctx.now.toISOString()).toBe(T1);
      return { save, reward: { xp: 0, levelsGained: [], completed: [], titles: [], cosmetics: [] } };
    });
    expect(result?.save).toBe(before);
    vi.advanceTimersByTime(1000);
    expect(write).not.toHaveBeenCalled();
    expect(store.getState().levelUp).toBeNull();
  });

  it('does nothing without a save', () => {
    const { store } = setup();
    const action = vi.fn(levelling);
    expect(store.apply(action)).toBeNull();
    expect(store.update((s) => s)).toBeNull();
    expect(action).not.toHaveBeenCalled();
  });
});

describe('createGameStore: dispose', () => {
  it('writes what is pending and stops listening to the page and other tabs', () => {
    const { store, saves } = setup({ raw: serializeSave(saveWith()) });
    store.update((s) => setReducedMotion(s, 'on'));
    store.dispose();
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'on' } });

    const write = vi.spyOn(saves, 'save');
    store.update((s) => setReducedMotion(s, 'off'));
    window.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(1000);
    store.flush();
    expect(write).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(stored(saves)).toMatchObject({ settings: { reducedMotion: 'on' } });
    saves.emitExternalChange();
    expect(store.getState().staleTab).toBe(false);
  });

  it('neither backs up nor writes for a new game after dispose', () => {
    const { store, saves } = setup({ raw: '{x' });
    store.dispose();
    store.newGame('a', null);
    vi.advanceTimersByTime(1000);
    store.flush();
    expect(saves.backups).toEqual([]);
    expect(saves.raw).toBe('{x');
  });
});

describe('title aliases', () => {
  function renamedBundle(): ReturnType<typeof makeTestBundle> {
    const bundle = makeTestBundle();
    const boss = Object.values(bundle.bosses)[0];
    if (boss === undefined) throw new Error('fixture boss');
    boss.reward = { title: '새 칭호', cosmetic: null, titleAliases: ['옛 칭호'] };
    return bundle;
  }

  function oldTitleSave(): SaveData {
    const save = newSave('견습생', null, clock);
    return { ...save, player: { ...save.player, titles: ['옛 칭호'], equippedTitle: '옛 칭호' } };
  }

  it('normalizes titles of the stored save', () => {
    const v2 = JSON.parse(serializeSave(oldTitleSave())) as {
      schemaVersion: number;
      player: Record<string, unknown>;
      progress: Record<string, unknown>;
    };
    delete v2.player['faction'];
    delete v2.progress['seenPrologues'];
    const raw = JSON.stringify({ ...v2, schemaVersion: 1 });
    const saves = new MemorySaves(raw);
    const store = createGameStore({ bundle: renamedBundle(), clock, saves });
    stores.push(store);
    expect(store.getState().save?.player.titles).toEqual(['새 칭호']);
    expect(store.getState().save?.player.equippedTitle).toBe('새 칭호');
  });

  it('normalizes titles of an imported save', () => {
    const saves = new MemorySaves(null);
    const store = createGameStore({ bundle: renamedBundle(), clock, saves });
    stores.push(store);
    store.replaceSave(oldTitleSave());
    expect(store.getState().save?.player.titles).toEqual(['새 칭호']);
  });
});

describe('createGameStore: the open book', () => {
  const bundle = makeTwoBookBundle();
  const bookId = (store: GameStore): string => store.getState().bookId;

  it('starts at the book of the stored save, and follows a save that replaces it', () => {
    const { store } = setup({ bundle, raw: serializeSave(saveWith(['c01-lesson-a', 'cpp01-lesson-a'])) });
    expect(bookId(store)).toBe('cpp');
    store.replaceSave(saveWith(['c01-lesson-a']));
    expect(bookId(store)).toBe('c');
    store.newGame('견습생', 'mudang');
    expect(bookId(store)).toBe('c');
  });

  it('is the book of the node or chapter opened, and stays so back on the map', () => {
    const { store } = setup({ bundle, raw: serializeSave(saveWith()) });
    expect(store.openNode('cpp01-lesson-a')).toBe(true);
    store.go({ name: 'map' });
    expect(bookId(store)).toBe('cpp');
    store.go({ name: 'review' });
    expect(bookId(store)).toBe('cpp');
    store.openPrologue('c01', 'map', true);
    expect(bookId(store)).toBe('c');
  });

  it('is the chapter\'s book when a chapter without a prologue leads straight to the map', () => {
    const { store } = setup({ bundle, raw: serializeSave(saveWith()) });
    store.openPrologue('cpp01', 'map', false);
    expect(store.getState()).toMatchObject({ bookId: 'cpp', screen: { name: 'map' } });
  });

  it('opens the map of a book, and leaves things alone for one it does not have', () => {
    const { store } = setup({ bundle, raw: serializeSave(saveWith()) });
    store.openBook('cpp');
    expect(store.getState()).toMatchObject({ bookId: 'cpp', screen: { name: 'map' } });
    store.openBook('py');
    expect(bookId(store)).toBe('cpp');
  });

  it('takes the book of the other tab\'s save when the game is taken over', () => {
    const { store, saves } = setup({ bundle, raw: serializeSave(saveWith(['c01-lesson-a'])) });
    store.go({ name: 'map' });
    saves.raw = serializeSave(saveWith(['c01-lesson-a', 'cpp01-lesson-a']));
    saves.emitExternalChange();
    store.resumeHere();
    expect(store.getState()).toMatchObject({ bookId: 'cpp', staleTab: false });
  });
});

describe('createGameStore: the open book after a reload', () => {
  const bundle = makeTwoBookBundle();
  const reload = (saves: MemorySaves): GameStore => {
    const store = createGameStore({ bundle, clock, saves });
    stores.push(store);
    return store;
  };

  it('is the one opened last, also when nothing in it was finished', () => {
    const { store, saves } = setup({ bundle, raw: serializeSave(saveWith(['c01-lesson-a'])) });
    store.openNode('cpp01-lesson-a');
    store.flush();
    expect(reload(saves).getState().bookId).toBe('cpp');
  });

  it('is the one gone back to', () => {
    const { store, saves } = setup({ bundle, raw: serializeSave(saveWith(['c01-lesson-a', 'cpp01-lesson-a'])) });
    store.openBook('c');
    expect(reload(saves).getState().bookId).toBe('c');
  });

  it("is the new save's own book once another save is in its place", () => {
    const { store, saves } = setup({ bundle, raw: serializeSave(saveWith(['cpp01-lesson-a'])) });
    store.newGame('견습생', 'mudang');
    store.flush();
    expect(reload(saves).getState().bookId).toBe('c');
  });

  it('is not one the content no longer has', () => {
    const { saves } = setup({ bundle, raw: serializeSave(saveWith(['cpp01-lesson-a'])) });
    saves.keepBook('py');
    expect(reload(saves).getState().bookId).toBe('cpp');
  });

  it('leaves the save as it was written before there were books', () => {
    const { store, saves } = setup({ bundle, raw: serializeSave(saveWith(['c01-lesson-a'])) });
    const before = saves.raw;
    store.openBook('cpp');
    store.flush();
    expect(saves.raw).toBe(before);
  });
});
