import { describe, expect, it } from 'vitest';
import type { Frame, FxModule } from './pixelfx.ts';
import { FX_REGISTRY, type FxEntry, type FxId } from './registry.ts';
import { createStage, type FxHandle, type Stage } from './stage.ts';

// These run the vendored pixelfx JavaScript as it is: no part of the effect is mocked.

const WIDTH = 320;
const HEIGHT = 180;
/** The plate colour #191E29, packed the pixelfx way (R in the low byte, opaque). */
const PLATE = 0xff291e19;
const HERO_AT = { x: 160, y: 150 };

function stageOf(reducedMotion = false, registry?: Record<string, FxEntry>): Stage {
  return createStage({ width: WIDTH, height: HEIGHT, background: PLATE, reducedMotion, registry });
}

/** Ticks in `dt` steps until `done` says so, failing after `limit` ticks rather than looping forever. */
function tickUntil(stage: Stage, done: () => boolean, dt = 0.01, limit = 1000): void {
  for (let i = 0; !done(); i++) {
    if (i >= limit) throw new Error('the stage never got there');
    stage.tick(dt);
  }
}

/** An effect that only records which layer it was asked to draw. */
function recorder(name: string, calls: string[]): FxModule {
  return {
    meta: { duration: 1, size: [8, 8], origin: [4, 4] },
    create: () => ({
      drawBack: () => calls.push(`back:${name}`),
      draw: () => calls.push(`front:${name}`),
    }),
  } as FxModule;
}

describe('createStage', () => {
  it('moves effects on by at most 50 ms a tick', () => {
    const stage = stageOf();
    const handle = stage.play('level-up', HERO_AT);
    stage.tick(1);
    expect(handle.t).toBe(0.05);
    stage.tick(-1);
    stage.tick(Number.NaN);
    expect(handle.t).toBe(0.05);
    expect(stage.now).toBe(0.05);
  });

  it("freezes every effect for the hit's freeze time", () => {
    const stage = stageOf();
    const first = stage.play('level-up', HERO_AT);
    for (let i = 0; i < 10; i++) stage.tick(0.01);
    const second = stage.play('level-up', { x: 80, y: 150 });

    tickUntil(stage, () => stage.frozen);
    // The first effect's hit at 0.28 s froze the stage on the tick that passed it.
    expect(first.t).toBeGreaterThan(0.28);
    expect(first.t).toBeLessThan(0.3);
    const [firstAt, secondAt, frozenAt] = [first.t, second.t, stage.now];

    let frozenTicks = 0;
    while (stage.frozen) {
      stage.tick(0.01);
      frozenTicks++;
      expect(first.t).toBe(firstAt);
      expect(second.t).toBe(secondAt);
      // The bodies move by stage time, so they stop with the effects.
      expect(stage.now).toBe(frozenAt);
    }
    expect(frozenTicks).toBe(5);

    stage.tick(0.01);
    expect(first.t).toBeCloseTo(firstAt + 0.01, 10);
    expect(second.t).toBeCloseTo(secondAt + 0.01, 10);
  });

  it('shakes the picture by whole pixels after the hit, and not at all with reduced motion', () => {
    const run = (reducedMotion: boolean): { shakes: [number, number][]; froze: boolean } => {
      const stage = stageOf(reducedMotion);
      stage.play('level-up', HERO_AT);
      const shakes: [number, number][] = [];
      let froze = false;
      for (let i = 0; i < 60; i++) {
        stage.tick(0.01);
        shakes.push([stage.shake[0], stage.shake[1]]);
        froze ||= stage.frozen;
      }
      return { shakes, froze };
    };

    const full = run(false);
    expect(full.froze).toBe(true);
    expect(full.shakes.some(([x, y]) => x !== 0 || y !== 0)).toBe(true);
    expect(full.shakes.flat().every(Number.isInteger)).toBe(true);
    expect(full.shakes.flat().every((v) => Math.abs(v) <= 2)).toBe(true);
    // The shake dies away by the end of its 0.14 s.
    expect(full.shakes.at(-1)).toEqual([0, 0]);

    const reduced = run(true);
    expect(reduced.froze).toBe(true);
    expect(reduced.shakes.every(([x, y]) => x === 0 && y === 0)).toBe(true);
  });

  it('shakes as fast on a 144 Hz screen as on a 60 Hz one', () => {
    /** How many times the picture changes side in one shake. */
    const turns = (hz: number): number => {
      const stage = stageOf(false, { blow: { mod: FX_REGISTRY['level-up'].mod, hits: [{ t: 0, freeze: 0, shake: 0.5, amp: 8 }] } });
      stage.play('blow' as FxId, HERO_AT);
      const sides: number[] = [];
      for (let i = 0; i < hz; i++) {
        stage.tick(1 / hz);
        if (stage.shake[0] !== 0) sides.push(Math.sign(stage.shake[0]));
      }
      return sides.filter((side, i) => i > 0 && side !== sides[i - 1]).length;
    };
    expect(turns(60)).toBeGreaterThan(5);
    expect(Math.abs(turns(144) - turns(60))).toBeLessThanOrEqual(1);
  });

  it.each([60, 120])('keeps an even beat in the shake when the frames of a %i Hz screen come a little early or late', (hz) => {
    const stage = stageOf(false, { blow: { mod: FX_REGISTRY['level-up'].mod, hits: [{ t: 0, freeze: 0, shake: 0.5, amp: 8 }] } });
    stage.play('blow' as FxId, HERO_AT);
    // Each frame lands up to 1 ms off its time, as requestAnimationFrame's do.
    const jitter = [0, 0.9, -0.8, 0.4, -0.9, 0.7, -0.3, 0.8, -0.6].map((ms) => ms / 1000);
    const at = (i: number): number => i / hz + (jitter[i % jitter.length] ?? 0);
    const runs: number[] = [];
    let last = 0;
    for (let i = 1; i < hz; i++) {
      stage.tick(at(i) - at(i - 1));
      const side = Math.sign(stage.shake[0]);
      if (side === 0) continue;
      if (side === last) runs[runs.length - 1] = (runs.at(-1) ?? 0) + 1;
      else runs.push(1);
      last = side;
    }
    // Every side but the last, which the shake's end cuts short.
    expect(runs.length).toBeGreaterThan(5);
    expect(new Set(runs.slice(0, -1))).toEqual(new Set([hz / 30]));
  });

  it('skips an effect marked for it when motion is reduced, and plays it otherwise', () => {
    const registry: Record<string, FxEntry> = {
      flash: { mod: FX_REGISTRY['level-up'].mod, hits: [], skipWhenReducedMotion: true },
    };
    const reduced = stageOf(true, registry);
    const skipped: FxHandle = reduced.play('flash' as FxId, HERO_AT);
    expect(skipped.done()).toBe(true);
    expect(skipped.t).toBe(0);
    expect(skipped.actorAlpha()).toBe(1);
    expect(reduced.active).toBe(0);
    expect(() => {
      skipped.stop();
      skipped.setLight(1);
    }).not.toThrow();

    const full = stageOf(false, registry);
    expect(full.play('flash' as FxId, HERO_AT).done()).toBe(false);
    expect(full.active).toBe(1);
  });

  it('drops effects that have ended, and stopAll ends them within 0.3 s', () => {
    const stage = stageOf();
    const handle = stage.play('level-up', HERO_AT);
    expect(stage.active).toBe(1);
    tickUntil(stage, () => handle.done(), 0.05);
    expect(handle.t).toBeGreaterThanOrEqual(3.2);
    expect(stage.active).toBe(0);

    stage.play('level-up', HERO_AT);
    stage.play('level-up', { x: 80, y: 150 });
    expect(stage.active).toBe(2);
    stage.stopAll();
    for (let i = 0; i < 6; i++) stage.tick(0.05);
    expect(stage.active).toBe(0);
    // A stopped effect fades out without freezing the stage at its hit.
    expect(stage.frozen).toBe(false);
  });

  it('turns the light of a playing effect up or down', () => {
    const brightness = (light: number): number => {
      const stage = stageOf();
      const handle = stage.play('level-up', HERO_AT);
      handle.setLight(light);
      for (let i = 0; i < 20; i++) stage.tick(0.02);
      const out = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
      stage.render(out, () => {});
      return out.reduce((sum, v) => sum + v, 0);
    };
    expect(brightness(0)).toBeLessThan(brightness(1));
  });

  it('draws every back layer, then the actors, then every front layer', () => {
    const calls: string[] = [];
    const stage = stageOf(false, { a: { mod: recorder('a', calls), hits: [] }, b: { mod: recorder('b', calls), hits: [] } });
    stage.play('a' as FxId, HERO_AT);
    stage.play('b' as FxId, HERO_AT);
    stage.tick(0.01);
    const out = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    stage.render(out, () => calls.push('actors'));
    expect(calls).toEqual(['back:a', 'back:b', 'actors', 'front:a', 'front:b']);
  });

  it('composites over the background, so every pixel is opaque', () => {
    const stage = stageOf();
    stage.play('level-up', HERO_AT);
    for (let i = 0; i < 20; i++) stage.tick(0.02);
    const out = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    let seen: Frame | null = null;
    stage.render(out, (frame) => {
      seen = frame;
    });
    expect(seen).not.toBeNull();
    for (let i = 3; i < out.length; i += 4) {
      if (out[i] !== 255) throw new Error(`pixel ${(i - 3) / 4} has alpha ${out[i]}`);
    }
    // The pillar of light is up at 0.4 s: some pixels are brighter than the plate.
    let lit = 0;
    for (let i = 0; i < out.length; i += 4) if ((out[i] ?? 0) > 0x19 + 40) lit++;
    expect(lit).toBeGreaterThan(100);
  });
});
