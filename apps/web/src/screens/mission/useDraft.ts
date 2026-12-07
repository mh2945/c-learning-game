import type { MissionId } from '@clg/core';
import { useCallback, useState } from 'react';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import type { GameStore } from '../../state/store.ts';

// Drafts live in memory for the page's lifetime: one set per store (a test's store is its own session)
// and, inside it, one per save, told apart by when the save was made. A new game or an imported save
// so starts every mission from its starter code, never from another save's code.
const draftsByStore = new WeakMap<GameStore, Map<string, string>>();

function draftsOf(store: GameStore): Map<string, string> {
  let drafts = draftsByStore.get(store);
  if (drafts === undefined) {
    drafts = new Map();
    draftsByStore.set(store, drafts);
  }
  return drafts;
}

/**
 * The code being written for `missionId` in the current save, and the way to change it: the draft left
 * there before, or `starter`. Leaving a mission (or a fight's finisher) and coming back finds the code
 * as it was left.
 */
export function useDraft(missionId: MissionId, starter: string): [string, (code: string) => void] {
  const store = useGameStore();
  const saveMadeAt = useGame((s) => s.save?.createdAt ?? '');
  const key = `${saveMadeAt}:${missionId}`;
  const [code, setCode] = useState(() => draftsOf(store).get(key) ?? starter);
  const change = useCallback(
    (next: string) => {
      setCode(next);
      draftsOf(store).set(key, next);
    },
    [store, key],
  );
  return [code, change];
}
