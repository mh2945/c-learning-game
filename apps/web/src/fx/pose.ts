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
  /**
   * The legs are set wide. A crouch takes their rows evenly from the waist to the feet: taken at the waist, as it is
   * otherwise (what is under it keeps its shape: a wheel, a hem), a slanting leg would come off at the hip.
   */
  stride?: true;
  /**
   * What the body holds, its hand with it: each thing as the boxes [x0, y0, x1, y1] its cells are in. It keeps its
   * shape when the body bends, where a row of its own would be folded away or leant further than the next.
   */
  held?: readonly (readonly (readonly [number, number, number, number])[])[];
  /** The cells that turn to the lid's colour in a blink. */
  eyes?: { cells: readonly (readonly [number, number])[]; lid: string };
}

/**
 * A drawing to pose. `rigid` marks (1) the arm of a blow and its weapon, drawn where the blow puts them: they never
 * wave though they cross the cloth, the rig's `reach` leaves them, and they keep their shape when the body bends.
 * `under` is the same grid without them: the body they lie on, which shows where the two bend apart.
 */
export interface Drawing extends PixelActor {
  rigid?: Uint8Array;
  under?: Uint32Array;
}

/** Room round the sprite for what a pose pushes out of it. */
const PAD = 12;
/** The feet: these last rows never lean. */
const FEET = 4;
/** How far above the waist the shoulders are: what is held leans with them. */
const SHOULDER = 9;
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
  // Each keeps its shape, in one piece: the arm of a blow, and the things the rig says are held.
  const blow: [number, number, number][] = [];
  const held = (rig.held ?? []).map((boxes) => ({ boxes, cells: [] as [number, number, number][] }));
  // A drawing of a blow has the arm where the blow puts it.
  const reach = actor.rigid === undefined ? Math.round(pose.reach) : 0;
  for (let j = 0; j < actor.h; j++) {
    const y = j + PAD - top;
    for (let i = 0; i < actor.w; i++) {
      let colour = actor.pixels[j * actor.w + i] ?? 0;
      if (actor.rigid?.[j * actor.w + i] === 1) {
        blow.push([i + PAD, j + PAD, colour]);
        colour = actor.under?.[j * actor.w + i] ?? 0;
      }
      if (colour === 0) continue;
      const x = i + PAD - left;
      const at = (j + PAD) * w + i + PAD;
      const inArm = rig.arm !== undefined && reach !== 0 && y >= rig.arm.top && y <= rig.arm.bottom && (x - rig.arm.joint) * rig.facing >= 0;
      const thing = held.find(({ boxes }) => boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1));
      if (thing !== undefined) {
        thing.cells.push([i + PAD + (inArm ? reach * rig.facing : 0), j + PAD, colour]);
        if (inArm && x === rig.arm?.joint) for (let n = 0; n < reach; n++) thing.cells.push([i + PAD + n * rig.facing, j + PAD, colour]);
        continue;
      }
      const wave = rig.cloth.find((c) => y >= c.top && y <= c.bottom && (x - c.root) * c.dir > 0);
      if (wave !== undefined && pose.sway !== 0) {
        const d = Math.abs(x - wave.root);
        const dy = Math.round(pose.sway * Math.sin(pose.phase - d * WAVE_STEP) * Math.min(1, d / WAVE_RISE));
        cloth.push([i + PAD, j + PAD + dy, colour]);
      } else if (rig.arm !== undefined && inArm) {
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
  const legs = floor - waist;
  const legRow = (r: number): number =>
    rig.stride === true && crouch > 0 && r < floor ? waist + Math.floor(((r - waist - crouch + 0.5) * legs) / (legs - crouch)) : Math.max(r, waist);
  for (let r = 0; r < h; r++) {
    const from = r - crouch < waist ? r - crouch : legRow(r);
    if (from < 0) continue;
    const dx = leant(r);
    for (let x = 0; x < w; x++) place(x + dx, r, body[from * w + x] ?? 0);
  }
  // What is held goes with the shoulder, or with its own nearest row, in one piece: over the body, and no lower than
  // the floor.
  for (const piece of [...held.map(({ cells }) => cells), blow]) {
    const ys = piece.map(([, y]) => y);
    const [high, low] = [Math.min(...ys), Math.max(...ys)];
    const sunk = Math.min(crouch, h - 1 - low);
    const dx = leant(Math.min(low, Math.max(high, waist - SHOULDER)) + sunk);
    for (const [x, y, colour] of piece) place(x + dx, y + sunk, colour);
  }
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
