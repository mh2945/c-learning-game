import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import type { GameState, GameStore } from './store.ts';

const GameStoreContext = createContext<GameStore | null>(null);

export function GameProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  return <GameStoreContext value={store}>{children}</GameStoreContext>;
}

export function useGameStore(): GameStore {
  const store = useContext(GameStoreContext);
  if (store === null) throw new Error('useGameStore must be used inside GameProvider');
  return store;
}

/**
 * Subscribes to one piece of game state and re-renders when it changes (compared with `Object.is`).
 *
 * The selector must return a stable value: a slice of the state (`s => s.save`, `s => s.screen`) or a
 * primitive (`s => s.save?.player.totalXp ?? 0`). A selector that builds a new object or array on each
 * call (`s => ({ a: s.save, b: s.screen })`, `s => s.save?.progress.completedNodes.map(...)`) makes every
 * snapshot look changed and React re-renders forever. Select the slices separately, or derive in render.
 */
export function useGame<T>(selector: (s: GameState) => T): T {
  const store = useGameStore();
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
