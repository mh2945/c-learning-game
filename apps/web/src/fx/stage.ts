import type { PixelActor } from './actor.ts';
import { compositeOver } from './composite.ts';
import {
  actorAlphaOf,
  clearFrame,
  createFrame,
  createFx,
  type Frame,
  type FxInstance,
  type HitTiming,
} from './pixelfx.ts';
import { FX_REGISTRY, type FxEntry, type FxId } from './registry.ts';

/** Where and how to play an effect. Left-out options keep the effect's own defaults. */
export interface PlayOptions {
  x: number;
  y: number;
  flip?: boolean;
  seed?: number;
  palette?: readonly string[];
  /** The spark colours of effects that take their own (melee/sword-slash). */
  sparks?: readonly string[];
  light?: number;
  text?: string;
  label?: string;
  actor?: PixelActor;
}

/** A playing effect. */
export interface FxHandle {
  /** Effect time in seconds; it stands still while the stage is frozen. */
  readonly t: number;
  stop(): void;
  /** The glow strength (0 none, 1 full), read every frame: the cast's second stage turns it up. */
  setLight(k: number): void;
  done(): boolean;
  /** How visible the effect wants the character it wraps (0 to 1). */
  actorAlpha(): number;
}

export interface Stage {
  play(id: FxId, opts: PlayOptions): FxHandle;
  /** Moves time on by `dt` seconds, cut to 0.05. While a hit-stop lasts, effect time stands still. */
  tick(dt: number): void;
  /** back layers → `drawActors` → front layers → composite over the background into `out` (RGBA). */
  render(out: Uint8ClampedArray, drawActors: (frame: Frame) => void): void;
  /** Where to put the picture this frame, in whole pixels. Always [0, 0] when motion is reduced. */
  readonly shake: readonly [number, number];
  readonly frozen: boolean;
  /** Stage time in seconds: it stands still while frozen, so bodies that move by it stop with the effects. */
  readonly now: number;
  /** How many effects are still playing. */
  readonly active: number;
  /** Stops every effect: all are gone within 0.3 s. */
  stopAll(): void;
}

export interface StageOptions {
  width: number;
  height: number;
  /** A colour, or one colour per pixel (width x height), packed like the frame's and opaque. */
  background: Uint32Array | number;
  reducedMotion: boolean;
  /** The effects `play` knows. Default: `FX_REGISTRY`. */
  registry?: Record<string, FxEntry>;
}

/** The longest step a tick takes, so a stalled tab does not jump an effect to its end. */
const MAX_DT = 0.05;
/** Leftover hit-stop below this is float noise, not time to wait. */
const EPSILON = 1e-9;
/** How long a shaken picture stays on one side, in seconds: two frames at 60 Hz, and as long on a faster screen. */
const SHAKE_SIDE_S = 1 / 30;
/** It changes side this much early, between the frames of a 60 or 120 Hz screen: on one, jitter would pick the side. */
const SHAKE_LEAD_S = SHAKE_SIDE_S / 8;

interface Playing {
  fx: FxInstance;
  mod: FxEntry['mod'];
  hits: readonly HitTiming[];
  /** Index of the next hit to fire (hits are kept in time order). */
  nextHit: number;
  /** A stopped effect fades out without firing its hits. */
  stopped: boolean;
}

const SKIPPED: FxHandle = {
  t: 0,
  stop() {},
  setLight() {},
  done: () => true,
  actorAlpha: () => 1,
};

/** The effect's options with the left-out ones dropped (an undefined value would hide a default). */
function fxOptions(opts: PlayOptions): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(opts)) {
    if (value !== undefined) out[key] = key === 'palette' || key === 'sparks' ? [...(value as readonly string[])] : value;
  }
  return out;
}

/**
 * The pixel stage, without React: a frame, the effects playing on it, the hit-stop clock and the shake.
 * `opts.background` and `opts.reducedMotion` are read each time they are needed, so a caller may hand in
 * getters that follow a live setting.
 *
 * Hit-stop: on the tick an effect's time passes a hit, every effect stops for the hit's freeze time
 * (the longest freeze wins); the time that comes in while frozen only wears the freeze down. Reduced
 * motion keeps the hit-stop (it is a pause, not motion; design §6.6) but never shakes.
 */
export function createStage(opts: StageOptions): Stage {
  const { width, height } = opts;
  const registry: Record<string, FxEntry> = opts.registry ?? FX_REGISTRY;
  const frame = createFrame(width, height);
  let playing: Playing[] = [];
  let now = 0;
  let freeze = 0;
  let shakeLeft = 0;
  let shakeLength = 0;
  let shakeAmp = 0;
  let shake: [number, number] = [0, 0];

  const live = (p: Playing): boolean => !p.fx.done();

  const fireHits = (p: Playing, from: number): void => {
    const to = p.fx.t;
    for (let hit = p.hits[p.nextHit]; hit !== undefined && from <= hit.t && hit.t < to; hit = p.hits[p.nextHit]) {
      p.nextHit++;
      if (p.stopped) continue;
      freeze = Math.max(freeze, hit.freeze);
      if (!opts.reducedMotion && hit.shake > 0) {
        shakeLeft = hit.shake;
        shakeLength = hit.shake;
        shakeAmp = hit.amp;
      }
    }
  };

  const nextShake = (): [number, number] => {
    if (opts.reducedMotion || shakeLeft <= 0) return [0, 0];
    // Changes side by the clock, not by the frame (a 144 Hz screen would only buzz), and dies away with the time left.
    const side = Math.floor((shakeLength - shakeLeft + SHAKE_LEAD_S) / SHAKE_SIDE_S) % 2 === 0 ? -1 : 1;
    const size = Math.round(shakeAmp * (shakeLeft / shakeLength));
    const half = Math.trunc(size / 2);
    return [size === 0 ? 0 : side * size, half === 0 ? 0 : -side * half];
  };

  return {
    play(id, playOpts) {
      const entry = registry[id];
      if (entry === undefined) throw new Error(`no effect called ${id}`);
      if (entry.skipWhenReducedMotion === true && opts.reducedMotion) return SKIPPED;
      const fx = createFx(entry.mod, fxOptions(playOpts));
      const p: Playing = { fx, mod: entry.mod, hits: [...entry.hits].sort((a, b) => a.t - b.t), nextHit: 0, stopped: false };
      playing.push(p);
      return {
        get t() {
          return fx.t;
        },
        stop() {
          p.stopped = true;
          fx.stop();
        },
        setLight(k) {
          fx.options.light = k;
        },
        done: () => fx.done(),
        actorAlpha: () => actorAlphaOf(p.mod, fx.t, fx.options),
      };
    },

    tick(rawDt) {
      const dt = Number.isFinite(rawDt) ? Math.min(MAX_DT, Math.max(0, rawDt)) : 0;
      playing = playing.filter(live);
      shakeLeft = Math.max(0, shakeLeft - dt);
      if (freeze > 0) {
        freeze = freeze - dt <= EPSILON ? 0 : freeze - dt;
      } else if (dt > 0) {
        now += dt;
        for (const p of playing) {
          const from = p.fx.t;
          p.fx.update(dt);
          fireHits(p, from);
        }
      }
      shake = nextShake();
    },

    render(out, drawActors) {
      clearFrame(frame);
      const shown = playing.filter(live);
      for (const p of shown) p.fx.draw(frame, 'back');
      drawActors(frame);
      for (const p of shown) p.fx.draw(frame, 'front');
      compositeOver(frame, out, opts.background);
    },

    get shake() {
      return opts.reducedMotion ? ([0, 0] as const) : shake;
    },
    get frozen() {
      return freeze > 0;
    },
    get now() {
      return now;
    },
    get active() {
      return playing.filter(live).length;
    },
    stopAll() {
      for (const p of playing) {
        p.stopped = true;
        p.fx.stop();
      }
    },
  };
}
