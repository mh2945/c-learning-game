import type { Figure } from '../art/frames.ts';
import { drawActorPixels, packColor, type PixelActor } from '../fx/actor.ts';
import { painterFor, type Frame } from '../fx/pixelfx.ts';
import { poseActor } from '../fx/pose.ts';
import { postureOf, type Doing } from './motion.ts';

/** A 1px rim that lifts a drawing with an ink outline off the dark stage (as in the level-up). */
const RIM = packColor('#4A5366');
/** The shadow at the feet: ink, see-through, over the two floor rows the fighter stands on. */
const SHADOW_ALPHA = 0.6;
const SHADOW_HALF = 13;
/** The afterimages of a rush: how long ago each is, in seconds, and how solid, the oldest first. */
const TRAIL = [
  { ago: 0.05, alpha: 0.28 },
  { ago: 0.025, alpha: 0.5 },
] as const;
/** The struck flash: the body's dark cells dark seal, the rest light seal. */
const FLASH_DARK = packColor('#4A1410');
const FLASH_LIGHT = packColor('#FF7A6B');
/** A cell darker than this (0 to 1) counts as dark. */
const DARK = 0.3;
const isDark = (c: number): boolean => 0.2126 * (c & 255) + 0.7152 * ((c >>> 8) & 255) + 0.0722 * ((c >>> 16) & 255) < DARK * 255;

/** The reflection in the wet floor: how tall it is beside the body, how solid, and how fast it ripples. */
const MIRROR_HEIGHT = 0.55;
const MIRROR_ALPHA = 0.22;
const MIRROR_RIPPLE = 1.5;

/** The neon's glow on the cells round it: how strong, how many cells far, how far it swells, and how long a swell takes. */
const GLOW = 0.075;
const GLOW_REACH = 4;
const GLOW_SWELL = 0.45;
const GLOW_S = 1.6;

export interface Fighter {
  figure: Figure;
  doing: Doing;
  /** Where it stands on the stage. */
  spot: number;
  /** The colour of its afterimages, packed. */
  trail: number;
  /** Shows the struck flash. */
  flash: boolean;
  /** Sets its breath apart from the other's, in seconds. */
  beat: number;
}

function flashOf(actor: PixelActor): PixelActor {
  return { ...actor, pixels: actor.pixels.map((c) => (c === 0 ? 0 : isDark(c) ? FLASH_DARK : FLASH_LIGHT)) };
}

/** A flat ellipse of ink under the feet, smaller the higher they are. */
function drawShadow(frame: Frame, x: number, floorY: number, lift: number): void {
  const half = Math.max(5, SHADOW_HALF - Math.round(lift / 2));
  const ink = ((Math.round(255 * SHADOW_ALPHA) << 24) | (0x24 << 16) | (0x14 << 8) | 0x12) >>> 0;
  for (let row = 0; row < 2; row++) {
    const reach = half - row * 3;
    const y = floorY + row - frame.oy;
    if (y < 0 || y >= frame.h) continue;
    for (let dx = -reach; dx <= reach; dx++) {
      const at = x + dx - frame.ox;
      if (at >= 0 && at < frame.w && frame.color[y * frame.w + at] === 0) frame.color[y * frame.w + at] = ink;
    }
  }
}

/**
 * The body upside down in the wet floor, from the row under `floorY`, each row pushed a cell aside by the ripple
 * at `time`. It fills empty cells only, so the shadow at the feet and the other fighter stay on top.
 */
function drawMirror(frame: Frame, actor: PixelActor, fx: number, fy: number, floorY: number, time: number): void {
  const { w, h } = actor;
  for (let y = floorY + 1; y < frame.oy + frame.h; y++) {
    const up = Math.round((y - floorY - 1) / MIRROR_HEIGHT) + 1;
    const j = floorY - up - fy - actor.y;
    if (j < 0) break;
    if (j >= h) continue;
    const ripple = Math.round(Math.sin(y * 1.9 + time * MIRROR_RIPPLE));
    for (let i = 0; i < w; i++) {
      const colour = actor.pixels[j * w + i] ?? 0;
      const x = fx + actor.x + i + ripple - frame.ox;
      const at = (y - frame.oy) * frame.w + x;
      if (colour === 0 || x < 0 || x >= frame.w || frame.color[at] !== 0) continue;
      frame.color[at] = ((Math.round(255 * MIRROR_ALPHA) << 24) | (colour & 0xffffff)) >>> 0;
    }
  }
}

/** The silhouette in one see-through colour: an afterimage. */
function drawTrail(frame: Frame, actor: PixelActor, fx: number, fy: number, colour: number, alpha: number): void {
  const ghost = ((Math.round(255 * alpha) << 24) | (colour & 0xffffff)) >>> 0;
  const { w, h, data } = actor.mask;
  for (let j = 0; j < h; j++) {
    const y = fy + actor.y + j - frame.oy;
    if (y < 0 || y >= frame.h) continue;
    for (let i = 0; i < w; i++) {
      const x = fx + actor.x + i - frame.ox;
      if (data[j * w + i] === 1 && x >= 0 && x < frame.w) frame.color[y * frame.w + x] = ghost;
    }
  }
}

/** The neon cells light the cells round them, `k` strong; never each other, so a neon keeps its own colour. */
function drawGlow(frame: Frame, actor: PixelActor, fx: number, fy: number, neon: readonly string[], k: number): void {
  const p = painterFor(frame).place(0, 0);
  const lit = new Set(neon.map(packColor));
  const { w } = actor;
  actor.pixels.forEach((colour, at) => {
    if (colour === 0 || !lit.has(colour)) return;
    const x = fx + actor.x + (at % w);
    const y = fy + actor.y + Math.floor(at / w);
    for (let dy = -GLOW_REACH; dy <= GLOW_REACH; dy++) {
      for (let dx = -GLOW_REACH; dx <= GLOW_REACH; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        const over = frame.color[(y + dy - frame.oy) * frame.w + x + dx - frame.ox] ?? 0;
        if (d <= GLOW_REACH && !lit.has(over)) p.light(x + dx, y + dy, colour, (k * GLOW) / Math.max(1, d));
      }
    }
  });
}

/** Draws the fighter as it is held at stage time `now`: its shadow and reflection, the afterimages of a rush, then the body. */
export function drawFighter(frame: Frame, fighter: Fighter, now: number, opts: { floorY: number; reducedMotion: boolean }): void {
  const { figure, doing, spot, beat } = fighter;
  const { rig } = figure;
  const { floorY, reducedMotion } = opts;
  const place = (t: number): { body: PixelActor; x: number; y: number; rush: number } => {
    const posture = postureOf(doing, t, { reducedMotion, beat });
    return {
      body: poseActor(figure.frames[posture.frame], rig, posture),
      x: spot + Math.round(posture.x) * rig.facing,
      y: floorY + Math.round(posture.y),
      rush: posture.rush,
    };
  };
  const is = place(now);
  const shown = fighter.flash ? flashOf(is.body) : is.body;
  drawShadow(frame, is.x, floorY, floorY - is.y);
  drawMirror(frame, shown, is.x, is.y, floorY, reducedMotion ? 0 : now);
  if (is.rush > 0) {
    for (const { ago, alpha } of TRAIL) {
      const was = place(Math.max(doing.since, now - ago));
      if (was.x !== is.x) drawTrail(frame, was.body, was.x, was.y, fighter.trail, alpha);
    }
  }
  drawActorPixels(frame, shown, is.x, is.y, figure.rim ? { outline: RIM } : {});
  const swell = reducedMotion ? 0 : GLOW_SWELL * Math.sin(((now + beat) / GLOW_S) * Math.PI * 2);
  if (!fighter.flash) drawGlow(frame, is.body, is.x, is.y, figure.neon, 1 + swell);
}
