import { describe, expect, it } from 'vitest';
import { bloom } from './bloom.ts';

const W = 41;
const H = 41;
const red = (picture: Uint32Array, x: number, y: number): number => (picture[y * W + x] ?? 0) & 255;

describe('bloom', () => {
  it('spreads one light evenly, brightest in its middle', () => {
    const light = new Float32Array(W * H * 3);
    light[(20 * W + 20) * 3] = 255 * 40;
    const picture = bloom(light, W, H);
    expect(red(picture, 20, 20)).toBeGreaterThan(red(picture, 23, 20));
    expect(red(picture, 23, 20)).toBeGreaterThan(red(picture, 32, 20));
    expect(red(picture, 32, 20)).toBeGreaterThan(0);
    for (const d of [1, 4, 9]) {
      expect(red(picture, 20 - d, 20)).toBe(red(picture, 20 + d, 20));
      expect(red(picture, 20, 20 - d)).toBe(red(picture, 20 + d, 20));
    }
  });

  it('fades off the edge of a picture smaller than the spread, the same from every corner', () => {
    const corner = (x: number, y: number): number[] => {
      const light = new Float32Array(5 * 5 * 3);
      light[(y * 5 + x) * 3] = 255 * 20;
      const picture = bloom(light, 5, 5);
      return [picture[y * 5 + x] ?? 0, picture[2 * 5 + 2] ?? 0].map((c) => c & 255);
    };
    const [at = 0, middle = 0] = corner(0, 0);
    expect(at).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(0);
    for (const [x, y] of [[4, 0], [0, 4], [4, 4]] as const) expect(corner(x, y)).toEqual([at, middle]);
  });

  it('is opaque black where there is no light', () => {
    expect(bloom(new Float32Array(W * H * 3), W, H).every((c) => c === 0xff000000)).toBe(true);
  });
});
