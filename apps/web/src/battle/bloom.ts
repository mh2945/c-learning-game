/** How far the light spreads, in cells, and how much of each spread is added: a hot core, a halo, a haze. */
const SPREADS = [
  { radius: 1, strength: 0.35 },
  { radius: 4, strength: 0.55 },
  { radius: 10, strength: 0.75 },
] as const;
/** Three box blurs in a row are close to a gaussian. */
const PASSES = 3;

/** One box blur of `radius` along x (`step` 1) or y (`step` w), with a running sum, so the radius costs nothing. */
function boxBlur(from: Float32Array, to: Float32Array, lines: number, length: number, step: number, lineStep: number, radius: number): void {
  const size = 2 * radius + 1;
  for (let line = 0; line < lines; line++) {
    const start = line * lineStep;
    for (let c = 0; c < 3; c++) {
      const at = (n: number): number => (n < 0 || n >= length ? 0 : (from[(start + n * step) * 3 + c] ?? 0));
      let sum = 0;
      for (let n = 0; n < radius; n++) sum += at(n);
      for (let n = 0; n < length; n++) {
        sum += at(n + radius);
        to[(start + n * step) * 3 + c] = sum / size;
        sum -= at(n - radius);
      }
    }
  }
}

/**
 * The light that spreads from `light` (red, green and blue per cell, 0 to 255 or more, row by row) as an
 * opaque w x h picture, black where no light reaches: laid over the stage with `mix-blend-mode: screen`.
 */
export function bloom(light: Float32Array, w: number, h: number): Uint32Array {
  const total = new Float32Array(light.length);
  for (const { radius, strength } of SPREADS) {
    const a = light.slice();
    const b = new Float32Array(light.length);
    for (let pass = 0; pass < PASSES; pass++) {
      boxBlur(a, b, h, w, 1, w, radius);
      boxBlur(b, a, w, h, w, 1, radius);
    }
    for (let i = 0; i < total.length; i++) total[i] = (total[i] ?? 0) + (a[i] ?? 0) * strength;
  }
  const byte = (i: number): number => Math.min(255, Math.max(0, Math.round(total[i] ?? 0)));
  return Uint32Array.from({ length: w * h }, (_, i) => ((255 << 24) | (byte(i * 3 + 2) << 16) | (byte(i * 3 + 1) << 8) | byte(i * 3)) >>> 0);
}
