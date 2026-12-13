import {
  allNodes,
  bookIdOf,
  bookOf,
  latestBook,
  markPrologueSeen,
  newSave,
  normalizeTitles,
  parseSave,
  pendingPrologue,
  serializeSave,
  type ActionResult,
  type BookId,
  type ChapterId,
  type Clock,
  type ContentBundle,
  type FactionId,
  type GameContext,
  type MapNode,
  type NodeId,
  type SaveData,
} from '@clg/core';
import { backupKeyAt, type SaveBackend } from './local-saves.ts';
import { statusOf } from './selectors.ts';

export type Screen =
  | { name: 'title' }
  | { name: 'map' }
  /** 만권루: every book, and the player's realm. */
  | { name: 'shelf' }
  | { name: 'character' }
  | { name: 'review' }
  | { name: 'lesson' | 'quiz' | 'mission' | 'battle'; nodeId: NodeId }
  /** A chapter's prologue, then `next`. A replay (from the map) records nothing. */
  | { name: 'prologue'; chapterId: ChapterId; next: NodeId | 'map'; replay: boolean }
  /** The closing scroll after a chapter's boss, then the map. */
  | { name: 'epilogue'; chapterId: ChapterId };

export type SaveStatus = 'saved' | 'pending' | 'error' | 'unavailable';

export interface GameState {
  save: SaveData | null;
  screen: Screen;
  /** The book whose map is shown: that of the node or chapter opened last, kept for the next visit (SaveBackend.keepBook). */
  bookId: BookId;
  /** Why the save found at start could not be read (a parseSave message). Cleared by a new or imported save. */
  storedSaveError: string | null;
  /** The localStorage key that keeps that unreadable save once a new or imported save replaces it. */
  unreadableBackupKey: string | null;
  /**
   * Another tab wrote the save while this one was playing: this tab stops saving, so it cannot overwrite that
   * progress, until `resumeHere`.
   */
  staleTab: boolean;
  saveStatus: SaveStatus;
  /** The level to celebrate (the highest one newly reached), until dismissed; one held back is not here yet. */
  levelUp: number | null;
}

export interface GameStore {
  getState(): GameState;
  subscribe(listener: () => void): () => void;
  /** What core actions need: the bundle and the clock's current time. */
  context(): GameContext;
  /** Starts over with `newSave` (a bad name throws its RangeError and changes nothing). */
  newGame(name: string, faction: FactionId | null): void;
  replaceSave(save: SaveData): void;
  /**
   * Takes the game over from the tab that made this one stale: that tab's save, on the map, and this tab saves
   * again (which in turn makes the other one stale). An unreadable save goes to the title. No-op when not stale.
   */
  resumeHere(): void;
  apply<R extends ActionResult>(action: (save: SaveData, ctx: GameContext) => R): R | null;
  update(fn: (save: SaveData, ctx: GameContext) => SaveData): SaveData | null;
  go(screen: Screen): void;
  /** Goes to the map of that book; one the content does not have changes nothing. */
  openBook(bookId: BookId): void;
  /**
   * Goes to the node's screen if the node is open or done, by way of its chapter's prologue when that
   * has not been seen yet. Locked or unknown: false, screen unchanged.
   */
  openNode(nodeId: NodeId): boolean;
  /** Shows the chapter's prologue before `next`; a chapter without one goes to `next` at once. */
  openPrologue(chapterId: ChapterId, next: NodeId | 'map', replay: boolean): void;
  /**
   * Ends the prologue on screen (it does nothing on any other screen): records it as seen unless it is
   * a replay, then goes to its `next`, the map or that node's screen.
   */
  finishPrologue(): void;
  dismissLevelUp(): void;
  /**
   * Holds the level-up dialog back while a screen plays something it would cover (the boss's fall). The
   * save is still applied and written at once; a level reached meanwhile goes to `levelUp` when the last
   * hold is released. Returns the release, which does nothing the second time.
   */
  holdLevelUp(): () => void;
  /** Writes a scheduled save now. */
  flush(): void;
  /** Writes anything pending, then stops listening to the page and to other tabs and never writes again. */
  dispose(): void;
}

const SCREEN_FOR_KIND = {
  lesson: 'lesson',
  quiz: 'quiz',
  mission: 'mission',
  boss: 'battle',
} as const satisfies Record<MapNode['kind'], Screen['name']>;

/**
 * The one store for game state. Every change to the save schedules a write `debounceMs` later; changes
 * in the meantime ride along with it, so a write happens at most `debounceMs` after the first unsaved
 * change. Hiding or leaving the page writes at once.
 */
export function createGameStore(deps: {
  bundle: ContentBundle;
  clock: Clock;
  saves: SaveBackend;
  debounceMs?: number;
}): GameStore {
  const { bundle, clock, saves, debounceMs = 300 } = deps;

  // An unreadable stored save, kept until backed up: nothing may overwrite it before then.
  let unreadable: string | null = null;

  /** What is stored now, read into the state's shape; `renamed`: the stored save has a title's old name. */
  const readStored = (): { stored: Pick<GameState, 'save' | 'bookId' | 'storedSaveError' | 'unreadableBackupKey'>; renamed: boolean } => {
    const raw = saves.load();
    const parsed = raw === null ? null : parseSave(raw);
    if (parsed === null || parsed.ok) {
      unreadable = null;
      const save = parsed === null ? null : normalizeTitles(parsed.save, bundle);
      const kept = save === null ? null : saves.loadBook();
      const bookId = bundle.books.find((b) => b.id === kept)?.id ?? latestBook(bundle, save).id;
      return { stored: { save, bookId, storedSaveError: null, unreadableBackupKey: null }, renamed: save !== (parsed?.save ?? null) };
    }
    unreadable = raw;
    return {
      stored: { save: null, bookId: latestBook(bundle, null).id, storedSaveError: parsed.error, unreadableBackupKey: backupKeyAt(clock.now()) },
      renamed: false,
    };
  };

  const start = readStored();
  let state: GameState = {
    ...start.stored,
    screen: { name: 'title' },
    staleTab: false,
    saveStatus: saves.available ? 'saved' : 'unavailable',
    levelUp: null,
  };
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Level-up holds out, and the highest level reached under them (shown when the last one is released).
  let holds = 0;
  let heldLevel: number | null = null;

  // Every change of screen comes through here, so whatever opens a node or a chapter also opens its book.
  const set = (patch: Partial<GameState>): void => {
    const { screen } = patch;
    const at = screen === undefined ? undefined : 'nodeId' in screen ? screen.nodeId : 'chapterId' in screen ? screen.chapterId : undefined;
    const book = at === undefined ? undefined : bookOf(bundle, at);
    const before = state.bookId;
    state = { ...state, ...(book === undefined ? {} : { bookId: book.id }), ...patch };
    if (state.bookId !== before && canWrite()) saves.keepBook(state.bookId);
    for (const listener of [...listeners]) listener();
  };

  const context = (): GameContext => ({ bundle, now: clock.now() });

  // Set by dispose() after its last flush; every timer, backup and write is gated through canWrite.
  let disposed = false;

  const canWrite = (): boolean => !disposed && !state.staleTab && state.saveStatus !== 'unavailable';

  const cancelWrite = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  const backupUnreadable = (): boolean => {
    if (unreadable === null || state.unreadableBackupKey === null) return true;
    try {
      saves.backup(state.unreadableBackupKey, unreadable);
      unreadable = null;
      return true;
    } catch {
      return false;
    }
  };

  const write = (): void => {
    cancelWrite();
    const save = state.save;
    if (save === null || !canWrite()) return;
    let ok = backupUnreadable();
    if (ok) {
      try {
        // Only the written copy gets the time; the save in memory stays as the actions left it.
        saves.save(serializeSave({ ...save, updatedAt: clock.now().toISOString() }));
      } catch {
        ok = false;
      }
    }
    const saveStatus = ok ? 'saved' : 'error';
    if (state.saveStatus !== saveStatus) set({ saveStatus });
  };

  // Applies a new save (plus any other state) and schedules its write. The same save object: no write.
  const change = (save: SaveData, extra: Partial<GameState> = {}): void => {
    if (save === state.save) {
      if (Object.keys(extra).length > 0) set(extra);
      return;
    }
    if (!canWrite()) {
      set({ ...extra, save });
      return;
    }
    // An earlier failure stays reported until a write succeeds.
    set(state.saveStatus === 'saved' ? { ...extra, save, saveStatus: 'pending' } : { ...extra, save });
    timer ??= setTimeout(write, debounceMs);
  };

  const replace = (save: SaveData): void => {
    if (canWrite()) backupUnreadable();
    heldLevel = null;
    change(normalizeTitles(save, bundle), { bookId: latestBook(bundle, save).id, storedSaveError: null, levelUp: null });
  };

  const flush = (): void => {
    if (timer !== null) write();
  };

  // The screen for an open or done node; null without a save, for an unknown node, or a locked one.
  const nodeScreen = (nodeId: NodeId): Screen | null => {
    const save = state.save;
    const node = allNodes(bundle).find((n) => n.id === nodeId);
    if (save === null || node === undefined || statusOf(nodeId, bundle, save) === 'locked') return null;
    return { name: SCREEN_FOR_KIND[node.kind], nodeId };
  };

  // Where a prologue leads: the map, or the node's screen (the map if that node cannot be opened).
  const screenAfterPrologue = (next: NodeId | 'map'): Screen =>
    (next === 'map' ? null : nodeScreen(next)) ?? { name: 'map' };

  // Titles renamed while loading: write the new names back instead of waiting for the next change.
  if (start.renamed && canWrite()) {
    set({ saveStatus: 'pending' });
    timer = setTimeout(write, debounceMs);
  }

  const onPageHide = (): void => flush();
  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') flush();
  };
  window.addEventListener('pagehide', onPageHide);
  document.addEventListener('visibilitychange', onVisibilityChange);
  const stopExternal = saves.onExternalChange(() => {
    cancelWrite();
    // Nothing is being played on the title screen, so it just shows the save as it is now.
    if (state.screen.name === 'title') set(readStored().stored);
    else if (!state.staleTab) set({ staleTab: true });
  });

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    context,
    newGame(name, faction) {
      replace(newSave(name, faction, clock));
    },
    replaceSave(save) {
      replace(save);
    },
    resumeHere() {
      if (!state.staleTab) return;
      heldLevel = null;
      const { stored } = readStored();
      set({
        ...stored,
        staleTab: false,
        saveStatus: saves.available ? 'saved' : 'unavailable',
        levelUp: null,
        screen: { name: stored.save === null ? 'title' : 'map' },
      });
    },
    apply(action) {
      const save = state.save;
      if (save === null) return null;
      const result = action(save, context());
      const { levelsGained } = result.reward;
      const level = levelsGained.length > 0 ? Math.max(...levelsGained) : null;
      if (level !== null && holds > 0) {
        heldLevel = Math.max(heldLevel ?? level, level);
        change(result.save);
      } else {
        change(result.save, level === null ? {} : { levelUp: level });
      }
      return result;
    },
    update(fn) {
      const save = state.save;
      if (save === null) return null;
      const next = fn(save, context());
      change(next);
      return next;
    },
    go(screen) {
      set({ screen });
    },
    openBook(bookId) {
      if (bundle.books.some((b) => b.id === bookId)) set({ bookId, screen: { name: 'map' } });
    },
    openNode(nodeId) {
      const save = state.save;
      const screen = nodeScreen(nodeId);
      if (save === null || screen === null) return false;
      const chapter = bundle.chapters.find((c) => c.nodes.some((n) => n.id === nodeId));
      if (chapter !== undefined && pendingPrologue(save, bundle, chapter.id)) {
        set({ screen: { name: 'prologue', chapterId: chapter.id, next: nodeId, replay: false } });
      } else {
        set({ screen });
      }
      return true;
    },
    openPrologue(chapterId, next, replay) {
      const chapter = bundle.chapters.find((c) => c.id === chapterId);
      set({
        ...(chapter === undefined ? {} : { bookId: bookIdOf(chapter.id) }),
        screen: chapter?.prologue === undefined ? screenAfterPrologue(next) : { name: 'prologue', chapterId, next, replay },
      });
    },
    finishPrologue() {
      const { screen, save } = state;
      if (screen.name !== 'prologue') return;
      const after = screenAfterPrologue(screen.next);
      if (screen.replay || save === null) set({ screen: after });
      else change(markPrologueSeen(save, screen.chapterId), { screen: after });
    },
    dismissLevelUp() {
      if (state.levelUp !== null) set({ levelUp: null });
    },
    holdLevelUp() {
      holds += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holds -= 1;
        if (holds > 0 || heldLevel === null) return;
        const level = Math.max(state.levelUp ?? heldLevel, heldLevel);
        heldLevel = null;
        set({ levelUp: level });
      };
    },
    flush,
    dispose() {
      flush();
      disposed = true;
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopExternal();
    },
  };
}
