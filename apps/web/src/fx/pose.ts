import { packColor, type PixelActor } from './actor.ts';

/**
 * How a body is held, in whole pixels once drawn. Everything horizontal is measured toward the enemy
 * (a rig's `facing` turns it into left or right), so one motion fits the hero and the boss.
 */
export interface Pose {
  /** Where the feet are, off the body's own spot. */
  x: number;
  /** How high the feet are off the floor (negative is up). */
  y: number;
  /** How far the body sinks into its legs; negative stretches it. */
  crouch: number;
  /** How far the head is toward the enemy (negative: thrown back), the feet staying. */
  lean: number;
  /** How far the weapon arm is out (negative: drawn in). */
  reach: number;
  /** How many pixels the cloth and the hair wave, and where in the wave they are (radians). */
  sway: number;
  phase: number;
  blink: boolean;
}

/** The sprite as it is drawn. */
export const STILL: Readonly<Pose> = { x: 0, y: 0, crouch: 0, lean: 0, reach: 0, sway: 0, phase: 0, blink: false };

/** Cloth or hair that waves: the cells of these rows past column `root`, on its `dir` side. */
export interface Cloth {
  top: number;
  bottom: number;
  root: number;
  dir: 1 | -1;
}

/** Where a sprite bends, in its own columns and rows (the base drawing, `w` x `h`). */
export interface Rig {
  w: number;
  h: number;
  /** 1 faces right, -1 faces left. */
  facing: 1 | -1;
  /** The first row of the legs or the skirt: a crouch folds the rows from here. */
  waist: number;
  /** The weapon arm: these rows, from column `joint` out on the facing side. */
  arm?: { top: number; bottom: number; joint: number };
  cloth: readonly Cloth[];
  /** The cells that turn to the lid's colour in a blink. */
  eyes?: { cells: readonly (readonly [number, number])[]; lid: string };
}

/**
 * A drawing to pose. `rigid` marks (1) what is held or stiff, a weapon or the arm that swings it: it never waves though
 * it crosses the cloth, and it keeps its shape when the body folds at the waist.
 */
export interface Drawing extends PixelActor {
  rigid?: Uint8Array;
}

/** Room round the sprite for what a pose pushes out of it. */
const PAD = 12;
/** The feet: these last rows never lean. */
const FEET = 4;
/** How far along the cloth the wave has moved per column, and the columns it takes to reach full height. */
const WAVE_STEP = 0.5;
const WAVE_RISE = 4;

/**
 * `actor` held in `pose` (its `x` and `y` are left to the caller, who places the feet). The result is an
 * actor of its own with the same feet, so the reflection and the effects treat it as any other. `actor` may be
 * drawn on a wider grid than the rig's base: its own x and y say where the base's columns start.
 */
export function poseActor(actor: Drawing, rig: Rig, pose: Pose): PixelActor {
  const w = actor.w + PAD * 2;
  const h = actor.h + PAD;
  // Column and row of this grid for a base column and row.
  const left = PAD - (actor.x + Math.floor(rig.w / 2));
  const top = PAD - (actor.y + rig.h);

  // The cells in place: the arm and the cloth moved, the eyes shut.
  const body = new Uint32Array(w * h);
  const cloth: [number, number, number][] = [];
  const arm: [number, number, number][] = [];
  const held: [number, number, number][] = [];
  // A drawing of a blow has the arm where the blow puts it.
  const reach = actor.rigid === undefined ? Math.round(pose.reach) : 0;
  for (let j = 0; j < actor.h; j++) {
    const y = j + PAD - top;
    for (let i = 0; i < actor.w; i++) {
      const colour = actor.pixels[j * actor.w + i] ?? 0;
      if (colour === 0) continue;
      const x = i + PAD - left;
      const at = (j + PAD) * w + i + PAD;
      if (actor.rigid?.[j * actor.w + i] === 1) {
        held.push([i + PAD, j + PAD, colour]);
        continue;
      }
      const wave = rig.cloth.find((c) => y >= c.top && y <= c.bottom && (x - c.root) * c.dir > 0);
      if (wave !== undefined && pose.sway !== 0) {
        const d = Math.abs(x - wave.root);
        const dy = Math.round(pose.sway * Math.sin(pose.phase - d * WAVE_STEP) * Math.min(1, d / WAVE_RISE));
        cloth.push([i + PAD, j + PAD + dy, colour]);
      } else if (rig.arm !== undefined && reach !== 0 && y >= rig.arm.top && y <= rig.arm.bottom && (x - rig.arm.joint) * rig.facing >= 0) {
        arm.push([i + PAD + reach * rig.facing, j + PAD, colour]);
        if (x === rig.arm.joint) for (let n = 0; n < reach; n++) arm.push([i + PAD + n * rig.facing, j + PAD, colour]);
      } else body[at] = colour;
    }
  }
  if (pose.blink && rig.eyes !== undefined) {
    const lid = packColor(rig.eyes.lid);
    for (const [x, y] of rig.eyes.cells) {
      const at = (y + top) * w + x + left;
      if (body[at] !== 0) body[at] = lid;
    }
  }
  const put = (x: number, y: number, colour: number, over: boolean): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    if (over || body[y * w + x] === 0) body[y * w + x] = colour;
  };
  for (const [x, y, colour] of cloth) put(x, y, colour, false);
  for (const [x, y, colour] of arm) put(x, y, colour, true);

  // The rows in place: the body sunk into the legs, each row leant by its height.
  const pixels = new Uint32Array(w * h);
  const data = new Uint8Array(w * h);
  const waist = rig.waist + top;
  const crouch = Math.round(pose.crouch);
  const floor = h - FEET;
  const leant = (r: number): number => Math.round(pose.lean * rig.facing * Math.min(1, Math.max(0, (floor - r) / (rig.h - FEET))));
  const place = (x: number, r: number, colour: number): void => {
    if (colour === 0 || x < 0 || x >= w || r < 0 || r >= h) return;
    pixels[r * w + x] = colour;
    data[r * w + x] = 1;
  };
  for (let r = 0; r < h; r++) {
    const from = r - crouch < waist ? r - crouch : Math.max(r, waist);
    if (from < 0) continue;
    const dx = leant(r);
    for (let x = 0; x < w; x++) place(x + dx, r, body[from * w + x] ?? 0);
  }
  // What is held sinks with the body in one piece, over it, and no lower than the floor.
  const sunk = Math.min(crouch, h - 1 - Math.max(...held.map(([, y]) => y)));
  for (const [x, y, colour] of held) place(x + leant(y + sunk), y + sunk, colour);
  return {
    mask: { w, h, data },
    pixels,
    x: actor.x - PAD,
    y: actor.y - PAD,
    w,
    h,
    k: actor.k,
    head: actor.head,
    chest: actor.chest,
  };
}
