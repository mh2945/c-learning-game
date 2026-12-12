import { packColor } from '../fx/actor.ts';
import type { Frame } from '../fx/pixelfx.ts';

/** How solid a mote is. */
const ALPHA = 0.6;
const tint = (hex: string): number => ((Math.round(255 * ALPHA) << 24) | (packColor(hex) & 0xffffff)) >>> 0;
const PINK = tint('#FFAADC');
const BLUE = tint('#A0D7FF');

/** Each mote's start, the cells it falls in a second, and its colour: the signs' light caught in the damp air. */
const MOTES = Array.from({ length: 26 }, (_, i) => ({
  x: i * 71,
  y: i * 37,
  speed: 4 + ((i * 13) % 7),
  colour: i % 3 === 0 ? BLUE : PINK,
}));
/** They drift to the right faster than they fall, and sway. */
const DRIFT = 1.7;
const SWAY = 5;

/**
 * Motes of light adrift over the stage at stage time `now`, in empty cells only: in front of the background,
 * behind the effects and the fighters. None with reduced motion.
 */
export function drawMotes(frame: Frame, now: number, reducedMotion: boolean): void {
  if (reducedMotion) return;
  const wrap = (v: number, size: number): number => ((Math.floor(v) % size) + size) % size;
  for (const { x, y, speed, colour } of MOTES) {
    const column = wrap(x + now * speed * DRIFT + Math.sin(now + speed) * SWAY, frame.w);
    const at = wrap(y + now * speed, frame.h) * frame.w + column;
    if (frame.color[at] === 0) frame.color[at] = colour;
  }
}
