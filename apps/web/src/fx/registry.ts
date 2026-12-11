import { FX_MODULES, actTimingHits, type FxModule, type HitTiming } from './pixelfx.ts';

/** The effects the app plays: the level-up, and the boss battle's (design §8). */
export type FxId =
  | 'level-up'
  | 'hit-spark'
  | 'crit-hit'
  | 'damage-number'
  | 'crit-number'
  | 'shield-block'
  | 'claw-swipe'
  | 'sword-slash'
  | 'claw-strike'
  | 'spell-charge'
  | 'rune-circle'
  | 'holy-smite'
  | 'impact-frame'
  | 'poof'
  | 'disintegrate'
  | 'iris';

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

/**
 * The hero's basic blow, in host values for every faction (design §12.6): the hit-spark's freeze, shake and
 * amplitude, so the faction's effect never changes the hit-stop. Only the instant moves, to the effect's contact.
 */
const blow = (t: number): HitTiming[] => [{ t, freeze: 0.07, shake: 0.14, amp: 2 }];

export const FX_REGISTRY: Record<FxId, FxEntry> = {
  'level-up': entry(FX_MODULES['ui/level-up']),
  // A blow lands: the host's hit-stop, since these have no act (design §8 table).
  'hit-spark': entry(FX_MODULES['impacts/hit-spark'], [{ t: 0, freeze: 0.07, shake: 0.14, amp: 2 }]),
  'crit-hit': entry(FX_MODULES['impacts/crit-hit'], [{ t: 0, freeze: 0.12, shake: 0.2, amp: 3 }]),
  'damage-number': entry(FX_MODULES['ui/damage-number']),
  'crit-number': entry(FX_MODULES['ui/crit-number']),
  'shield-block': entry(FX_MODULES['impacts/shield-block']),
  'claw-swipe': entry(FX_MODULES['melee/claw-swipe']),
  // 무당's light-sword cut and 마교's mechanical claw, as the hero's blow (not the boss's own claw above):
  // the module's act would bring its own hit-stops, the host's values replace them.
  'sword-slash': { mod: FX_MODULES['melee/sword-slash'], hits: blow(0.06) },
  'claw-strike': { mod: FX_MODULES['melee/claw-swipe'], hits: blow(0.12) },
  'spell-charge': entry(FX_MODULES['arcane/spell-charge']),
  'rune-circle': entry(FX_MODULES['arcane/rune-circle']),
  // The bolt is played itself (F9: the move's chain drops the palette, and the finisher is seal red),
  // with the move's own act for its hit-stops: the move starts the bolt at its t = 0, so the times agree.
  'holy-smite': entry(FX_MODULES['holy/smite'], actTimingHits(FX_MODULES['moves/holy-smite']) ?? []),
  // The one full-screen flash (inverts the whole stage for 0.13 s), off when motion is reduced.
  'impact-frame': entry(FX_MODULES['impacts/impact-frame'], [], { skipWhenReducedMotion: true }),
  'poof': entry(FX_MODULES['spawn/poof']),
  'disintegrate': entry(FX_MODULES['spawn/disintegrate']),
  // A screen transition: with reduced motion the defeat notice comes at once instead.
  'iris': entry(FX_MODULES['transitions/iris'], [], { skipWhenReducedMotion: true }),
};
