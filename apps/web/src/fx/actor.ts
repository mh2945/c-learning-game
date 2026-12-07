import type { Frame } from './pixelfx.ts';

/**
 * A character an effect can wrap, the same shape as pixelfx's `stockActor(2)`: in local space with its
 * feet at (0, 0), so its mask's top-left is (x, y). Effects read `mask` (which cells are body), `pixels`
 * (their colours, 0 where empty), `head` and `chest`.
 */
export interface PixelActor {
  mask: { w: number; h: number; data: Uint8Array };
  pixels: Uint32Array;
  x: number;
  y: number;
  w: number;
  h: number;
  k: 2;
  head: [number, number];
  chest: [number, number];
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** '#rgb' or '#rrggbb' packed as pixelfx packs colours: R in the low byte, opaque alpha in the high one. */
export function packColor(hex: string): number {
  if (!HEX.test(hex)) throw new RangeError(`not a colour: ${hex}`);
  const digits = hex.length === 4 ? [...hex.slice(1)].map((d) => d + d).join('') : hex.slice(1);
  const value = Number.parseInt(digits, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/**
 * An actor from a sprite: one string per row, one character per cell, `'.'` empty and any other
 * character a key of `pal`. Throws a RangeError for no rows, ragged rows or a key `pal` lacks.
 */
export function actorFromSprite(rows: readonly string[], pal: Readonly<Record<string, string>>): PixelActor {
  const w = rows[0]?.length ?? 0;
  const h = rows.length;
  if (w === 0) throw new RangeError('a sprite needs at least one row and one column');
  const colors = new Map<string, number>();
  const data = new Uint8Array(w * h);
  const pixels = new Uint32Array(w * h);
  rows.forEach((row, y) => {
    if (row.length !== w) throw new RangeError(`sprite row ${y} is ${row.length} cells wide, not ${w}`);
    [...row].forEach((cell, x) => {
      if (cell === '.') return;
      let color = colors.get(cell);
      if (color === undefined) {
        const hex = pal[cell];
        if (hex === undefined) throw new RangeError(`the palette has no colour for '${cell}'`);
        color = packColor(hex);
        colors.set(cell, color);
      }
      data[y * w + x] = 1;
      pixels[y * w + x] = color;
    });
  });
  const x = -Math.floor(w / 2);
  const y = -h;
  return { mask: { w, h, data }, pixels, x, y, w, h, k: 2, head: [0, y], chest: [0, Math.round(-h * 0.68)] };
}

/**
 * Writes the actor's coloured cells into `frame.color` with its feet at (fx, fy); cells off the frame
 * are skipped. `outline` (a packed colour) first rings the silhouette with a 1px rim, so a sprite with
 * a dark outline still stands out on a dark stage.
 */
export function drawActorPixels(frame: Frame, actor: PixelActor, fx: number, fy: number, opts: { outline?: number } = {}): void {
  const left = Math.round(fx) + actor.x - frame.ox;
  const top = Math.round(fy) + actor.y - frame.oy;
  const { w, h, data } = actor.mask;
  const put = (x: number, y: number, color: number): void => {
    if (x >= 0 && y >= 0 && x < frame.w && y < frame.h) frame.color[y * frame.w + x] = color;
  };
  if (opts.outline !== undefined) {
    const body = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < w && j < h && data[j * w + i] === 1;
    for (let j = -1; j <= h; j++) {
      for (let i = -1; i <= w; i++) {
        if (!body(i, j) && (body(i - 1, j) || body(i + 1, j) || body(i, j - 1) || body(i, j + 1))) put(left + i, top + j, opts.outline);
      }
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const color = actor.pixels[j * w + i] ?? 0;
      if (color !== 0) put(left + i, top + j, color);
    }
  }
}
