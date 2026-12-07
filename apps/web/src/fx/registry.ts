import { FX_MODULES, actTimingHits, type FxModule, type HitTiming } from './pixelfx.ts';

/** The effects the app plays. Task 11 adds the battle effects. */
export type FxId = 'level-up';

export interface FxEntry {
  mod: FxModule;
  /** When the stage freezes and shakes, in effect time. */
  hits: readonly HitTiming[];
  /** Not played at all when motion is reduced (full-screen flashes and transitions). */
  skipWhenReducedMotion?: boolean;
}

/**
 * An entry for `mod`. Its hit-stops come from the effect's own act when it has one (design §8: the
 * original act values win); otherwise the host's values, `hostHits`.
 */
function entry(mod: FxModule, hostHits: readonly HitTiming[] = [], extra: Pick<FxEntry, 'skipWhenReducedMotion'> = {}): FxEntry {
  return { mod, hits: actTimingHits(mod) ?? hostHits, ...extra };
}

export const FX_REGISTRY: Record<FxId, FxEntry> = {
  'level-up': entry(FX_MODULES['ui/level-up']),
};
