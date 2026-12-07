// The one door from TypeScript to the vendored pixelfx JavaScript (src/vendor/pixelfx, MIT, see its
// VENDOR.md). The vendor files are never edited, so their types are declared here and nowhere else;
// every other file imports pixelfx through this module.
import * as core from '../vendor/pixelfx/core/index.js';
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
} as const satisfies Record<string, FxModule>;
