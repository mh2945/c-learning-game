import type { BattleEvent } from '@clg/core';
import { useEffect, useState } from 'react';

const NONE: readonly BattleEvent[] = [];

/** A fighter's life as its gauge shows it, and what the last blow took (the cells that flash as they go out). */
export interface Life {
  hp: number;
  lost: number;
}

/**
 * The life to show while `events` play: what was on screen before them until their blow lands, `ms` after they
 * come, then `hp`. With no blow, or nothing to wait for (`ms` 0), `hp` is shown at once. A blow that has landed
 * stays landed, even if its wait changes afterwards (reduced motion turned off).
 */
export function useLanded(hp: number, events: readonly BattleEvent[], ms: number): Life {
  const [shown, setShown] = useState({ events, hp, lost: 0 });
  const [landedFor, setLandedFor] = useState<readonly BattleEvent[]>(NONE);
  useEffect(() => {
    if (ms === 0) return;
    const id = window.setTimeout(() => setLandedFor(events), ms);
    return () => window.clearTimeout(id);
  }, [events, ms]);

  const landed = ms === 0 || landedFor === events || shown.events === events;
  if (!landed) return { hp: shown.hp, lost: 0 };
  if (shown.events === events && shown.hp === hp) return { hp, lost: shown.lost };
  // Kept while rendering, so the next blow finds what was on screen before it.
  const next = { events, hp, lost: Math.max(0, shown.hp - hp) };
  setShown(next);
  return { hp, lost: next.lost };
}
