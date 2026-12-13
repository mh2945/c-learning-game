import type { Frame } from './pixelfx.ts';

/**
 * Lays `frame` (its colours, then its added light) over `background` into `out`, RGBA bytes. It gives the very
 * picture pixelfx's own `composite` gives over a background, for less work: most of a stage is bare background,
 * so that is copied whole and only the cells something was drawn on are blended. `background` is a colour or one
 * colour per pixel, packed like the frame's and opaque.
 */
export function compositeOver(frame: Frame, out: Uint8ClampedArray, background: Uint32Array | number): void {
  const { color, light } = frame;
  const flat = typeof background === 'number';
  const whole = new Uint32Array(out.buffer, out.byteOffset, color.length);
  if (flat) whole.fill(background);
  else whole.set(background);

  for (let i = 0; i < color.length; i++) {
    const over = color[i] ?? 0;
    const glow = (light[i] ?? 0) & 0xffffff;
    if (over === 0 && glow === 0) continue;
    const alpha = over >>> 24;
    let r = over & 255;
    let g = (over >>> 8) & 255;
    let b = (over >>> 16) & 255;
    if (alpha < 255) {
      const under = flat ? background : (background[i] ?? 0);
      const k = alpha / 255;
      r = r * k + (under & 255) * (1 - k);
      g = g * k + ((under >>> 8) & 255) * (1 - k);
      b = b * k + ((under >>> 16) & 255) * (1 - k);
    }
    // The bytes are clamped: light past white stays white.
    const at = i * 4;
    out[at] = r + (glow & 255);
    out[at + 1] = g + ((glow >>> 8) & 255);
    out[at + 2] = b + ((glow >>> 16) & 255);
    out[at + 3] = 255;
  }
}
