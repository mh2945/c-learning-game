/** A colour as red, green and blue, 0 to 255. */
export type Rgb = readonly [number, number, number];

export function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `a` turned towards `b` by `k` (0 to 1). */
export function mix(a: Rgb, b: Rgb, k: number): Rgb {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** A 4 x 4 ordered dither, each step between 0 and 1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)] ?? 0.5;

/** Numbers from 0 to 1 that look scattered but are the same every time (mulberry32). */
export function scatter(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Brush {
  readonly w: number;
  readonly h: number;
  /** Red, green and blue per cell: what is painted, and what shines. */
  readonly paint: Float32Array;
  readonly light: Float32Array;
  /** Paints a cell, `k` solid (1 covers it); what is painted over shines that much less. */
  set(x: number, y: number, c: Rgb, k?: number): void;
  /** Paints a cell that shines, `strength` strong. */
  lit(x: number, y: number, c: Rgb, strength: number): void;
  rect(x: number, y: number, w: number, h: number, c: Rgb, k?: number): void;
  litRect(x: number, y: number, w: number, h: number, c: Rgb, strength: number): void;
  /** Lights the '#' cells of pixel rows at (x, y). */
  letters(rows: readonly string[], x: number, y: number, c: Rgb, strength: number): void;
}

/** A w x h picture to paint on, and its light. Cells off the picture are skipped. */
export function createBrush(w: number, h: number): Brush {
  const paint = new Float32Array(w * h * 3);
  const light = new Float32Array(w * h * 3);
  const set: Brush['set'] = (x, y, c, k = 1) => {
    const X = Math.trunc(x);
    const Y = Math.trunc(y);
    if (X < 0 || Y < 0 || X >= w || Y >= h) return;
    const i = (Y * w + X) * 3;
    for (let n = 0; n < 3; n++) {
      const was = paint[i + n] ?? 0;
      paint[i + n] = was + ((c[n] ?? 0) - was) * k;
      light[i + n] = (light[i + n] ?? 0) * (1 - k);
    }
  };
  const lit: Brush['lit'] = (x, y, c, strength) => {
    const X = Math.trunc(x);
    const Y = Math.trunc(y);
    if (X < 0 || Y < 0 || X >= w || Y >= h) return;
    const i = (Y * w + X) * 3;
    paint.set(c, i);
    for (let n = 0; n < 3; n++) light[i + n] = (c[n] ?? 0) * strength;
  };
  return {
    w,
    h,
    paint,
    light,
    set,
    lit,
    rect(x, y, rw, rh, c, k = 1) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, c, k);
    },
    litRect(x, y, rw, rh, c, strength) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) lit(x + i, y + j, c, strength);
    },
    letters(rows, x, y, c, strength) {
      rows.forEach((row, j) => {
        [...row].forEach((cell, i) => {
          if (cell === '#') lit(x + i, y + j, c, strength);
        });
      });
    },
  };
}
