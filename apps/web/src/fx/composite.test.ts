import { describe, expect, it } from 'vitest';
import { stagePicture } from '../battle/stage-bg.ts';
import { compositeOver } from './composite.ts';
import { clearFrame, composite, createFrame, createFx, type Frame } from './pixelfx.ts';
import { FX_REGISTRY, type FxId } from './registry.ts';

const WIDTH = 320;
const HEIGHT = 180;
/** The plate colour #191E29, packed the pixelfx way (R in the low byte, opaque). */
const PLATE = 0xff291e19;

/** The first place two pictures differ, or null: a failed compare of 230,400 bytes would print them all. */
function firstDifference(a: Uint8ClampedArray, b: Uint8ClampedArray): string | null {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return `byte ${i % 4} of pixel (${(i >> 2) % WIDTH}, ${Math.floor((i >> 2) / WIDTH)}): ${a[i]} and ${b[i]}`;
  }
  return null;
}

/** `frame` laid over `background` by this app and by pixelfx itself, each into a buffer with old pixels in it. */
function both(frame: Frame, background: Uint32Array | number): [Uint8ClampedArray, Uint8ClampedArray] {
  const ours = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(7);
  const theirs = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(7);
  compositeOver(frame, ours, background);
  composite(frame, theirs, background);
  return [ours, theirs];
}

describe('compositeOver', () => {
  it('shows the background where nothing is drawn', () => {
    const { pixels } = stagePicture();
    const [ours, theirs] = both(createFrame(WIDTH, HEIGHT), pixels);
    expect(firstDifference(ours, theirs)).toBeNull();
    expect([...ours.slice(0, 4)]).toEqual([...new Uint8Array(pixels.buffer, pixels.byteOffset, 4)]);
  });

  it.each(Object.keys(FX_REGISTRY) as FxId[])('gives the very picture pixelfx gives for %s', (id) => {
    const { mod } = FX_REGISTRY[id];
    const frame = createFrame(WIDTH, HEIGHT);
    for (const background of [stagePicture().pixels, PLATE]) {
      const fx = createFx(mod, { x: 160, y: 120, text: '-10' });
      let drawn = 0;
      for (let step = 0; step < 12; step++) {
        fx.update(0.05);
        clearFrame(frame);
        fx.draw(frame);
        drawn += frame.color.reduce((n, c) => n + (c === 0 ? 0 : 1), 0) + frame.light.reduce((n, l) => n + (l === 0 ? 0 : 1), 0);
        const [ours, theirs] = both(frame, background);
        expect(firstDifference(ours, theirs), `step ${step}`).toBeNull();
      }
      expect(drawn, 'the effect drew nothing, so nothing was compared').toBeGreaterThan(0);
    }
  });
});
