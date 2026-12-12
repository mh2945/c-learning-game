import { describe, expect, it } from 'vitest';
import { clearFrame, createFrame, type Frame } from '../fx/pixelfx.ts';
import { STAGE_LAYOUT } from './choreography.ts';
import { drawMotes } from './motes.ts';

const { width, height } = STAGE_LAYOUT;

function drawn(now: number, reducedMotion = false): Frame {
  const frame = clearFrame(createFrame(width, height));
  drawMotes(frame, now, reducedMotion);
  return frame;
}
const filled = (frame: Frame): number => frame.color.filter((c) => c !== 0).length;

describe('drawMotes', () => {
  it('floats a few see-through lights over the stage, always moving', () => {
    for (const now of [0, 7.3, 640]) {
      const frame = drawn(now);
      expect(filled(frame), `at ${now}`).toBeGreaterThan(15);
      expect(filled(frame), `at ${now}`).toBeLessThanOrEqual(26);
      expect(frame.color.every((c) => c === 0 || c >>> 24 < 255)).toBe(true);
    }
    expect(drawn(1).color).not.toEqual(drawn(0).color);
  });

  it('leaves what an effect drew before it', () => {
    const frame = clearFrame(createFrame(width, height));
    frame.color.fill(0xff0000ff);
    drawMotes(frame, 2, false);
    expect(frame.color.every((c) => c === 0xff0000ff)).toBe(true);
  });

  it('draws none with reduced motion', () => {
    expect(filled(drawn(3, true))).toBe(0);
  });
});
