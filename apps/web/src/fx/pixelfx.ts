// The one door from TypeScript to the vendored pixelfx JavaScript (src/vendor/pixelfx, MIT, see its
// VENDOR.md). The vendor files are never edited, so their types are declared here and nowhere else;
// every other file imports pixelfx through this module.
import * as core from '../vendor/pixelfx/core/index.js';
import * as runeCircle from '../vendor/pixelfx/fx/arcane/rune-circle.js';
import * as spellCharge from '../vendor/pixelfx/fx/arcane/spell-charge.js';
import * as smite from '../vendor/pixelfx/fx/holy/smite.js';
import * as critHit from '../vendor/pixelfx/fx/impacts/crit-hit.js';
import * as hitSpark from '../vendor/pixelfx/fx/impacts/hit-spark.js';
import * as impactFrame from '../vendor/pixelfx/fx/impacts/impact-frame.js';
import * as shieldBlock from '../vendor/pixelfx/fx/impacts/shield-block.js';
import * as clawSwipe from '../vendor/pixelfx/fx/melee/claw-swipe.js';
import * as swordSlash from '../vendor/pixelfx/fx/melee/sword-slash.js';
import * as holySmite from '../vendor/pixelfx/fx/moves/holy-smite.js';
import * as disintegrate from '../vendor/pixelfx/fx/spawn/disintegrate.js';
import * as poof from '../vendor/pixelfx/fx/spawn/poof.js';
import * as iris from '../vendor/pixelfx/fx/transitions/iris.js';
import * as critNumber from '../vendor/pixelfx/fx/ui/crit-number.js';
import * as damageNumber from '../vendor/pixelfx/fx/ui/damage-number.js';
import * as levelUp from '../vendor/pixelfx/fx/ui/level-up.js';

/**
 * A w x h buffer whose top-left sits at (ox, oy). `color` holds opaque pixels and `light` additive glow,
 * both packed like ImageData bytes (R in the low byte, alpha in the high one).
 */
export interface Frame {
  w: number;
  h: number;
  ox: number;
  oy: number;
  color: Uint32Array;
  light: Uint32Array;
}

/** An effect module (`src/fx/<category>/<name>.js`): what the host needs from it. */
export interface FxModule {
  meta: { duration: number; loop?: boolean; size: [number, number]; origin: [number, number] };
  /** The character's choreography, when the effect has one (read through `actTimingHits`). */
  act?: unknown;
  /** How visible the character should be at time t (1 when the effect does not say). */
  actorAlpha?: (t: number) => number;
}

/** A live effect from `createFx`. `options` are the resolved options; the effect reads them every frame. */
export interface FxInstance {
  readonly t: number;
  options: Record<string, unknown>;
  update(dt: number): void;
  /** Draws the back layer, the front layer, or (no layer) both. */
  draw(frame: Frame, layer?: 'back' | 'front'): void;
  /** Lets it end: a loop fades out, a one-shot is cut short (both over 0.3 s). */
  stop(): void;
  done(): boolean;
}

/** One hit of an act: at effect time `t`, stop everything for `freeze` s and shake by `amp` px for `shake` s. */
export interface HitTiming {
  t: number;
  freeze: number;
  shake: number;
  amp: number;
}

/** The pixelfx painter for a frame. Only what this app calls is declared. */
export interface Painter {
  place(x: number, y: number, flip?: boolean, angle?: number): Painter;
  sprite(rows: readonly string[], pal: Readonly<Record<string, string>>, x: number, y: number, opts?: { a?: number }): void;
  /** Adds light of a packed colour to one pixel, `k` strong (0 to 1). */
  light(x: number, y: number, color: number, k: number): void;
}

interface VendorCore {
  createFrame(w: number, h: number, ox?: number, oy?: number): Frame;
  clearFrame(frame: Frame): Frame;
  createFx(mod: FxModule, options?: Record<string, unknown>): FxInstance;
  composite(frame: Frame, out: Uint8ClampedArray, bg?: Uint32Array | number | null, lightK?: number): Uint8ClampedArray;
  painterFor(frame: Frame): Painter;
  actTiming(mod: FxModule): { hits: { t: number; freeze: number; shake: number; amp: number }[] } | null;
  actorAlphaOf(mod: FxModule, t: number, options?: Record<string, unknown>): number;
  PAL: Readonly<Record<string, readonly string[]>>;
}

const vendor = core as unknown as VendorCore;

export const createFrame: VendorCore['createFrame'] = vendor.createFrame;
export const clearFrame: VendorCore['clearFrame'] = vendor.clearFrame;
/** A live instance of `mod`. Options left undefined must be left out: they would hide the effect's defaults. */
export const createFx: VendorCore['createFx'] = vendor.createFx;
/** Color over `bg` (a color, a frame-sized buffer, or null for transparent) plus light, into RGBA bytes. */
export const composite: VendorCore['composite'] = vendor.composite;
export const painterFor: VendorCore['painterFor'] = vendor.painterFor;
export const actorAlphaOf: VendorCore['actorAlphaOf'] = vendor.actorAlphaOf;
/** The pixelfx colour ramps, dark to bright (`PAL.holy`, `PAL.gold`, `PAL.dust`, ...). */
export const PAL: VendorCore['PAL'] = vendor.PAL;

/** The hits of the effect's own act (time, freeze, shake, amplitude), or null when it has no act. */
export function actTimingHits(mod: FxModule): HitTiming[] | null {
  const timing = vendor.actTiming(mod);
  if (timing === null) return null;
  return timing.hits.map(({ t, freeze, shake, amp }) => ({ t, freeze, shake, amp }));
}

/** The vendored effect modules, by their pixelfx id. */
export const FX_MODULES = {
  'ui/level-up': levelUp as unknown as FxModule,
  'ui/damage-number': damageNumber as unknown as FxModule,
  'ui/crit-number': critNumber as unknown as FxModule,
  'impacts/hit-spark': hitSpark as unknown as FxModule,
  'impacts/crit-hit': critHit as unknown as FxModule,
  'impacts/shield-block': shieldBlock as unknown as FxModule,
  'impacts/impact-frame': impactFrame as unknown as FxModule,
  'melee/claw-swipe': clawSwipe as unknown as FxModule,
  'melee/sword-slash': swordSlash as unknown as FxModule,
  'arcane/spell-charge': spellCharge as unknown as FxModule,
  'arcane/rune-circle': runeCircle as unknown as FxModule,
  /** The whole move (raise both hands, bring the bolt down 118 px ahead); read for its act's hit-stops. */
  'moves/holy-smite': holySmite as unknown as FxModule,
  /** The bolt itself. The move above plays it through `chain`, which does not pass a palette on. */
  'holy/smite': smite as unknown as FxModule,
  'spawn/poof': poof as unknown as FxModule,
  'spawn/disintegrate': disintegrate as unknown as FxModule,
  'transitions/iris': iris as unknown as FxModule,
} as const satisfies Record<string, FxModule>;
