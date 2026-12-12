import { describe, expect, it } from 'vitest';
import { packColor } from '../fx/actor.ts';
import { STAGE_LAYOUT } from './choreography.ts';
import { paintStage, stagePicture } from './stage-bg.ts';

const { width, height, groundY } = STAGE_LAYOUT;

/** A cell as the player sees it: the light laid over the picture (`screen`), channel by channel. */
const seen = (picture: number, light: number): number =>
  [0, 8, 16].reduce((c, s) => c | (Math.round(255 - ((255 - ((picture >>> s) & 255)) * (255 - ((light >>> s) & 255))) / 255) << s), 0);

/** The brightness of a packed colour, 0 to 1. */
const bright = (c: number): number => (0.2126 * (c & 255) + 0.7152 * ((c >>> 8) & 255) + 0.0722 * ((c >>> 16) & 255)) / 255;

describe('paintStage', () => {
  const { pixels, glow } = paintStage();
  const row = (y: number) => new Set(pixels.subarray(y * width, (y + 1) * width));

  it('paints every pixel of the stage and of its light, opaque', () => {
    for (const picture of [pixels, glow]) {
      expect(picture).toHaveLength(width * height);
      expect(picture.every((c) => c >>> 24 === 255)).toBe(true);
    }
  });

  it('keeps the floor where the actors stand', () => {
    expect(groundY).toBe(150);
    // The floor's lit top line runs the whole width in one colour; the row above it is something else.
    expect(row(groundY).size).toBe(1);
    expect(row(groundY - 1)).not.toEqual(row(groundY));
  });

  it('paints the same picture every time, and once for the game', () => {
    const again = paintStage();
    expect(again.pixels).toEqual(pixels);
    expect(again.glow).toEqual(glow);
    expect(stagePicture()).toBe(stagePicture());
  });

  it("leaves 혼돈문's verdigris and 마교's vermilion to the fighters", () => {
    const colours = new Set(pixels);
    for (const neon of ['#41E0A8', '#FF4A5C']) expect(colours.has(packColor(neon)), neon).toBe(false);
  });

  it("puts nothing bright behind the fighters' heads", () => {
    for (const [from, to] of [
      [77, 123],
      [194, 234],
    ] as const) {
      let most = 0;
      for (let y = 110; y <= 126; y++) for (let x = from; x <= to; x++) most = Math.max(most, bright(seen(pixels[y * width + x] ?? 0, glow[y * width + x] ?? 0)));
      expect(most, `x ${from}-${to}`).toBeLessThanOrEqual(0.5);
    }
  });

  it('gives light to lay over the city', () => {
    const top = Math.max(...Array.from(glow.subarray(0, groundY * width), bright));
    expect(top).toBeGreaterThan(0.2);
  });
});
