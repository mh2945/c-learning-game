import { packColor } from '../fx/actor.ts';
import type { Frame } from '../fx/pixelfx.ts';

/** How solid a mote is. */
const ALPHA = 0.6;
const tint = (hex: string): number => ((Math.round(255 * ALPHA) << 24) | (packColor(hex) & 0xffffff)) >>> 0;
const PINK = tint('#FFAADC');
const BLUE = tint('#A0D7FF');

/** Each mote's start, its speed in cells a second, and its colour: the signs' light caught in the damp air. */
const MOTES = Array.from({ length: 26 }, (_, i) => ({
  x: i * 71,
  y: i * 37,
  speed: 4 + ((i * 13) % 7),
  colour: i % 3 === 0 ? BLUE : PINK,
}));
/** They drift to the right faster than they fall, and sway. */
const DRIFT = 1.7;
const SWAY = 5;

/** Motes of light adrift over the stage at stage time `now`, behind whatever is drawn next; none with reduced motion. */
export function drawMotes(frame: Frame, now: number, reducedMotion: boolean): void {
  if (reducedMotion) return;
  const wrap = (v: number, size: number): number => ((Math.floor(v) % size) + size) % size;
  for (const { x, y, speed, colour } of MOTES) {
    const at = wrap(x + now * speed * DRIFT + Math.sin(now + speed) * SWAY, frame.w);
    frame.color[wrap(y + now * speed, frame.h) * frame.w + at] = colour;
  }
}
