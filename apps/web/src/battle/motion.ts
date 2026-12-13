import { STILL, type Pose } from '../fx/pose.ts';
import type { FrameName } from '../art/frames.ts';

/** What a fighter does between blows, until the next one: breathing, on guard while a question is open, casting. */
export type Stance = 'idle' | 'ready' | 'cast';

/** One thing a fighter does, start to end; then it is back in its stance (the last three hold instead). */
export type ActName =
  | 'attack' // the hero rushes in, strikes and leaps back
  | 'attackBlocked' // the same, thrown off by the boss's guard
  | 'claw' // the boss winds up, pounces and rakes
  | 'hurt' // struck: thrown back, then steady
  | 'guard' // braces behind the shield
  | 'smite' // the finisher: the weapon held high, then brought down as the bolt lands
  | 'smitten' // the finisher's bolt, taken
  | 'fizzle' // the cast bursts in the hand
  | 'still' // holds the plain drawing: the disintegration draws the boss itself
  | 'cheer' // the win: the weapon up
  | 'kneel'; // the defeat: down on the knees

export interface Posture extends Pose {
  frame: FrameName;
  /** How strongly the body leaves afterimages (0 none, 1 full): it is rushing. */
  rush: number;
}

interface Key extends Partial<Pose> {
  /** Milliseconds from the start of the act. */
  at: number;
  /** The drawing from this key on. */
  frame?: FrameName;
  rush?: number;
  /** How the body gets here from the key before: eased both ends, arriving fast (`out`), or at once. */
  ease?: 'out' | 'snap';
}

interface Act {
  keys: readonly Key[];
  /** The moment of the blow: with reduced motion the act starts here, without its wind-up. */
  contact: number;
  /** Stays in its last key instead of going back to the stance. */
  hold?: boolean;
}

/** How far a fighter rushes: from its own spot to a melee effect's, 58 px from the other's body, and 2 px in. */
const RUSH_PX = 60;
/** With reduced motion the rush is a short step (design §8). */
const STEP_PX = 16;

/**
 * When a blow's effects start, in ms after its act does. The striking drawing is there two or three frames
 * before (`REACH_MS`), so a hit-stop that comes with the effect's first frame catches the strike.
 */
export const STRIKE_MS = 250;
const REACH_MS = 210;

const RECOVER: readonly Key[] = [
  { at: 860, crouch: 2, lean: 1 },
  { at: 960 },
];

const ACTS: Readonly<Record<ActName, Act>> = {
  attack: {
    contact: STRIKE_MS,
    keys: [
      { at: 0 },
      { at: 70, crouch: 2, lean: -2, x: -4, frame: 'windup' },
      { at: 135, crouch: 4, lean: -4, x: -8 },
      { at: 140, crouch: 4, lean: 2, x: -4, frame: 'dash', rush: 1, ease: 'snap' },
      { at: 180, crouch: 2, lean: 4, x: RUSH_PX * 0.65, frame: 'swing', rush: 1 },
      { at: 205, crouch: 2, lean: 5, x: RUSH_PX - 6, rush: 1 },
      { at: REACH_MS, crouch: 3, lean: 6, x: RUSH_PX, frame: 'strike', ease: 'snap' },
      { at: 330, crouch: 4, lean: 5, x: RUSH_PX + 3, ease: 'out' },
      { at: 470, crouch: 3, lean: 3, x: RUSH_PX + 3 },
      { at: 520, crouch: 4, lean: 0, x: RUSH_PX, frame: 'stand' },
      { at: 660, lean: -3, x: RUSH_PX * 0.45, y: -9 },
      { at: 790, crouch: 4, lean: 2, x: 0 },
      ...RECOVER,
    ],
  },
  attackBlocked: {
    contact: STRIKE_MS,
    keys: [
      { at: 0 },
      { at: 70, crouch: 2, lean: -2, x: -4, frame: 'windup' },
      { at: 135, crouch: 4, lean: -4, x: -8 },
      { at: 140, crouch: 4, lean: 2, x: -4, frame: 'dash', rush: 1, ease: 'snap' },
      { at: 180, crouch: 2, lean: 4, x: RUSH_PX * 0.62, frame: 'swing', rush: 1 },
      { at: 205, crouch: 2, lean: 5, x: RUSH_PX - 8, rush: 1 },
      { at: REACH_MS, crouch: 3, lean: 6, x: RUSH_PX - 2, frame: 'strike', ease: 'snap' },
      // The guard throws him back faster than he came, off balance.
      { at: 320, crouch: 1, lean: -5, x: RUSH_PX - 12, frame: 'windup', ease: 'out' },
      { at: 480, lean: -6, x: RUSH_PX * 0.45, y: -11, frame: 'stand' },
      { at: 620, crouch: 5, lean: -3, x: 0 },
      { at: 740, crouch: 4, lean: 2, x: -3 },
      ...RECOVER,
    ],
  },
  claw: {
    contact: STRIKE_MS,
    keys: [
      { at: 0 },
      { at: 60, crouch: 3, lean: -2, x: -3, reach: -2, frame: 'windup' },
      { at: 150, crouch: 4, lean: -4, x: -8, reach: -3 },
      { at: 205, crouch: 2, lean: 4, x: RUSH_PX - 6, reach: 1, rush: 1 },
      { at: REACH_MS, crouch: 3, lean: 5, x: RUSH_PX, reach: 4, frame: 'swing', ease: 'snap' },
      // The marks tear open one after another: the arm comes down with them.
      { at: STRIKE_MS + 35, crouch: 4, lean: 6, x: RUSH_PX, reach: 4, frame: 'strike', ease: 'snap' },
      { at: 420, crouch: 5, lean: 5, x: RUSH_PX, reach: 4, ease: 'out' },
      { at: 620, crouch: 4, lean: 3, x: RUSH_PX, reach: 2 },
      { at: 680, crouch: 3, lean: 1, x: RUSH_PX, frame: 'stand' },
      { at: 780, lean: -2, x: RUSH_PX * 0.4, y: -7 },
      { at: 900, crouch: 3, lean: 1, x: 0 },
      { at: 1050 },
    ],
  },
  hurt: {
    contact: 0,
    keys: [
      { at: 0, crouch: 1, lean: -4, x: -5, ease: 'snap' },
      { at: 90, crouch: 2, lean: -6, x: -10, ease: 'out' },
      { at: 170, crouch: 3, lean: -5, x: -9 },
      { at: 330, crouch: 3, lean: -2, x: -6 },
      { at: 480, crouch: 1, lean: 1, x: -1 },
      { at: 580 },
    ],
  },
  guard: {
    contact: STRIKE_MS,
    keys: [
      { at: 0 },
      { at: 170, crouch: 4, lean: 1, reach: -2 },
      { at: STRIKE_MS, crouch: 5, lean: -1, x: -3, reach: -2, ease: 'snap' },
      { at: 330, crouch: 4, lean: 0, x: -4, reach: -2, ease: 'out' },
      { at: 620, crouch: 3, lean: 0, x: -3, reach: -1 },
      { at: 800 },
    ],
  },
  smite: {
    contact: 470,
    keys: [
      { at: 0, crouch: 0, frame: 'windup', ease: 'snap' },
      { at: 220, crouch: -1, lean: -2, y: -3 },
      { at: 400, crouch: -1, lean: -3, y: -5 },
      { at: 405, crouch: 1, lean: 2, x: 2, y: -2, frame: 'swing', ease: 'snap' },
      { at: 435, crouch: 4, lean: 5, x: 5, frame: 'strike', ease: 'snap' },
      { at: 560, crouch: 5, lean: 5, x: 7, ease: 'out' },
      { at: 950, crouch: 4, lean: 3, x: 6 },
      { at: 1060, crouch: 2, lean: 1, x: 2, frame: 'stand' },
      { at: 1200 },
    ],
  },
  smitten: {
    contact: 0,
    keys: [
      { at: 0, crouch: 6, lean: 2, ease: 'snap' },
      { at: 120, crouch: 7, lean: -5, x: -8, ease: 'out' },
      { at: 420, crouch: 6, lean: -4, x: -8 },
      { at: 700, crouch: 3, lean: -1, x: -4 },
      { at: 900 },
    ],
  },
  fizzle: {
    contact: 0,
    keys: [
      { at: 0, crouch: 2, lean: -4, x: -4, frame: 'windup', ease: 'snap' },
      { at: 110, crouch: 3, lean: -5, x: -9, frame: 'stand', ease: 'out' },
      { at: 420, crouch: 4, lean: 2, x: -7 },
      { at: 700 },
    ],
  },
  still: { contact: 0, hold: true, keys: [{ at: 0 }] },
  cheer: {
    contact: 0,
    hold: true,
    keys: [
      { at: 0 },
      { at: 700 },
      { at: 820, crouch: 4 },
      { at: 940, crouch: -1, y: -8, frame: 'windup', ease: 'out' },
      { at: 1080, crouch: 3 },
      { at: 1200, crouch: 0 },
    ],
  },
  kneel: {
    contact: 420,
    hold: true,
    keys: [
      { at: 0, crouch: 1, lean: -3, x: -4 },
      { at: 180, crouch: 3, lean: 2, x: -3 },
      { at: 320, crouch: 6.5, lean: 4, x: -3, frame: 'kneel' },
      { at: 420, crouch: 9, lean: 5, x: -3 },
      { at: 520, crouch: 8, lean: 6, x: -3 },
    ],
  },
};

/** With reduced motion a drawing on its way somewhere gives place to the one it comes from or goes to. */
const STILL_FRAME: Partial<Record<FrameName, FrameName>> = { dash: 'windup', swing: 'strike' };

const CHANNELS = ['x', 'y', 'crouch', 'lean', 'reach', 'rush'] as const;

/** How long an act takes, in ms. */
export function actLength(act: ActName): number {
  return ACTS[act].keys.at(-1)?.at ?? 0;
}

/** The body `ms` into `act`, without its breath and cloth. Every channel a key leaves out is 0 there. */
function keyed(act: Act, ms: number): Omit<Posture, 'sway' | 'phase' | 'blink'> {
  let before: Key = act.keys[0] ?? { at: 0 };
  let after: Key = before;
  let frame: FrameName = 'stand';
  for (const key of act.keys) {
    after = key;
    if (key.at > ms) break;
    before = key;
    frame = key.frame ?? frame;
  }
  const span = after.at - before.at;
  const u = span <= 0 ? 0 : Math.min(1, Math.max(0, (ms - before.at) / span));
  const k = after.ease === 'snap' ? 0 : after.ease === 'out' ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u);
  const out = { x: 0, y: 0, crouch: 0, lean: 0, reach: 0, rush: 0, frame };
  for (const c of CHANNELS) out[c] = (before[c] ?? 0) + ((after[c] ?? 0) - (before[c] ?? 0)) * k;
  return out;
}

/** The cloth steps at 12 drawings a second, like the limbs of a hand-drawn sprite. */
const FPS = 12;
/** One breath, in seconds: on guard it is quicker. */
const BREATH_S = { idle: 2.4, ready: 1.5, cast: 1.2 } as const;
/** A blink every so often, for this long. */
const BLINK_EVERY_S = 3.7;
const BLINK_S = 0.13;

/** What a fighter is doing: its stance, and the act over it since stage time `since` (seconds). */
export interface Doing {
  stance: Stance;
  act: ActName | null;
  since: number;
}

/** When the act's blow falls, in ms after it starts. */
export function contactOf(act: ActName): number {
  return ACTS[act].contact;
}

/**
 * `doing` at the moment its blow falls. The effects come by the clock on the wall, the body by stage time, which
 * a slow frame leaves behind: then the act skips ahead to its blow, so the two still meet. It is never set back.
 */
export function atBlow(doing: Doing, now: number): Doing {
  if (doing.act === null) return doing;
  const since = now - contactOf(doing.act) / 1000;
  return since < doing.since ? { ...doing, since } : doing;
}

/**
 * How the fighter is held at stage time `now` (seconds). `beat` sets two fighters' breaths apart. Stage time
 * stands still in a hit-stop, so the bodies freeze with the blow. With reduced motion nothing moves by itself
 * (design §6.6): no breath, no waving cloth; an act starts at its blow, shows its drawing and steps at most
 * `STEP_PX`.
 */
export function postureOf(doing: Doing, now: number, opts: { reducedMotion: boolean; beat?: number }): Posture {
  const { reducedMotion, beat = 0 } = opts;
  const act = doing.act === null ? null : ACTS[doing.act];
  const ms = (now - doing.since) * 1000 + (reducedMotion ? (act?.contact ?? 0) : 0);
  if (act !== null && (act.hold === true || ms < (act.keys.at(-1)?.at ?? 0))) {
    const held = keyed(act, ms);
    if (doing.act === 'still') return { ...STILL, frame: 'stand', rush: 0 };
    if (reducedMotion) {
      const x = Math.max(-STEP_PX, Math.min(STEP_PX, Math.round((held.x / RUSH_PX) * STEP_PX)));
      const down = doing.act === 'kneel' ? { crouch: held.crouch, lean: held.lean } : {};
      return { ...STILL, ...down, x, frame: STILL_FRAME[held.frame] ?? held.frame, rush: 0 };
    }
    const fast = Math.min(1, Math.abs(held.lean) / 4);
    return { ...held, sway: 1 + fast, phase: Math.floor(now * FPS) * 0.9, blink: false };
  }
  const frame: FrameName = doing.stance === 'cast' ? 'windup' : 'stand';
  if (reducedMotion) return { ...STILL, frame, rush: 0 };
  const t = now + beat;
  const breath = 0.5 - 0.5 * Math.cos((t / BREATH_S[doing.stance]) * Math.PI * 2);
  const base = { ...STILL, frame, rush: 0, phase: (Math.floor(t * FPS) / FPS) * 3.2, blink: t % BLINK_EVERY_S < BLINK_S };
  // The weapon arm follows the breath a little late, and the weight shifts from foot to foot every two breaths.
  const late = Math.sin((t / BREATH_S[doing.stance] - 0.2) * Math.PI * 2);
  const weight = Math.sin((t / BREATH_S[doing.stance]) * Math.PI);
  const arm = late > 0.35 ? 1 : late < -0.35 ? -1 : 0;
  switch (doing.stance) {
    case 'idle':
      return { ...base, crouch: breath > 0.8 ? 2 : breath > 0.3 ? 1 : 0, lean: weight > 0 ? 1 : 0, reach: arm, sway: 1.6 };
    case 'ready':
      return { ...base, crouch: breath > 0.5 ? 4 : 2, lean: weight > 0 ? 3 : 2, reach: arm, sway: 2 };
    case 'cast':
      return { ...base, crouch: breath > 0.5 ? 1 : 0, y: breath > 0.8 ? -1 : 0, sway: 2 };
  }
}
