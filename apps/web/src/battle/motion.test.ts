import { describe, expect, it } from 'vitest';
import { STILL } from '../fx/pose.ts';
import { STRIKE_MS, actLength, atBlow, postureOf, type ActName, type Doing, type Posture, type Stance } from './motion.ts';

const at = (act: ActName | null, ms: number, opts: { stance?: Stance; reducedMotion?: boolean } = {}): Posture => {
  const doing: Doing = { stance: opts.stance ?? 'idle', act, since: 10 };
  return postureOf(doing, 10 + ms / 1000, { reducedMotion: opts.reducedMotion ?? false });
};
/** The postures of a stretch of time, every 20 ms. */
const over = (act: ActName | null, ms: number, opts: Parameters<typeof at>[2] = {}): Posture[] =>
  Array.from({ length: Math.ceil(ms / 20) }, (_, i) => at(act, i * 20, opts));
const ACTS: ActName[] = ['attack', 'attackBlocked', 'claw', 'hurt', 'guard', 'smite', 'smitten', 'fizzle', 'still', 'cheer', 'kneel'];

describe('a fighter between blows', () => {
  it('breathes, waves its cloth and blinks while idle, its feet in place', () => {
    const idle = over(null, 4000);
    expect(new Set(idle.map((p) => p.crouch)).size).toBeGreaterThan(1);
    expect(new Set(idle.map((p) => p.phase)).size).toBeGreaterThan(20);
    expect(idle.some((p) => p.blink)).toBe(true);
    expect(idle.filter((p) => p.blink).length).toBeLessThan(idle.length / 10);
    for (const p of idle) expect([p.x, p.y, p.frame]).toEqual([0, 0, 'stand']);
  });

  it('is lower and forward on guard, and holds the weapon up while casting', () => {
    const low = (stance: Stance): number => Math.min(...over(null, 3000, { stance }).map((p) => p.crouch));
    expect(low('ready')).toBeGreaterThan(low('idle'));
    expect(at(null, 0, { stance: 'ready' }).lean).toBeGreaterThan(0);
    expect(at(null, 0, { stance: 'cast' }).frame).toBe('windup');
  });

  it('holds still with reduced motion', () => {
    for (const p of over(null, 4000, { reducedMotion: true })) expect(p).toEqual({ ...STILL, frame: 'stand', rush: 0 });
  });
});

describe('an act', () => {
  it('attack: winds up away from the boss, rushes in, strikes before the effect starts, and comes back', () => {
    const windup = over('attack', 130);
    expect(Math.min(...windup.map((p) => p.x))).toBeLessThan(0);
    expect(at('attack', 120).frame).toBe('windup');
    expect(at('attack', 160)).toMatchObject({ frame: 'dash' });
    expect(at('attack', 160).rush).toBeGreaterThan(0);
    // A swing is two 60 Hz frames on its way, still rushing.
    expect(at('attack', 190)).toMatchObject({ frame: 'swing' });
    expect(at('attack', 190).rush).toBeGreaterThan(0);
    // Two 60 Hz frames early: a hit-stop on the effect's first frame must catch the strike, not the rush.
    expect(at('attack', STRIKE_MS - 34)).toMatchObject({ frame: 'strike' });
    expect(at('attack', STRIKE_MS).x).toBeGreaterThanOrEqual(60);
    expect(at('attack', actLength('attack'))).toMatchObject({ x: 0, y: 0, frame: 'stand' });
  });

  it('claw: the boss is on the hero when the rake starts', () => {
    expect(Math.min(...over('claw', 160).map((p) => p.x))).toBeLessThan(0);
    expect(at('claw', STRIKE_MS - 34).x).toBe(60);
    expect(at('claw', STRIKE_MS).reach).toBeGreaterThan(0);
  });

  it('claw: the arm is up before the pounce, over the hero as the first mark opens, and down with the last', () => {
    expect(at('claw', 100).frame).toBe('windup');
    expect(at('claw', STRIKE_MS).frame).toBe('swing');
    // melee/claw-swipe opens its three marks 40, 80 and 120 ms in.
    for (const ms of [40, 80, 120, 300]) expect(at('claw', STRIKE_MS + ms).frame, `${ms} ms in`).toBe('strike');
    expect(at('claw', 800).frame).toBe('stand');
  });

  it('smite: swings the weapon down into its blow', () => {
    expect([at('smite', 390).frame, at('smite', 420).frame, at('smite', 440).frame]).toEqual(['windup', 'swing', 'strike']);
  });

  it('hurt and smitten: knocked away from the first frame', () => {
    for (const act of ['hurt', 'smitten'] as const) {
      const far = Math.min(...over(act, 300).map((p) => p.x));
      expect(far, act).toBeLessThanOrEqual(-8);
    }
    expect(at('hurt', 0).x).toBeLessThan(0);
  });

  it('is caught up to its blow when slow frames left it behind, and never set back', () => {
    const doing: Doing = { stance: 'idle', act: 'attack', since: 10 };
    const late = atBlow(doing, 10.12);
    expect(postureOf(late, 10.12, { reducedMotion: false }).frame).toBe('strike');
    expect(atBlow(doing, 10.3)).toEqual(doing);
    expect(atBlow({ ...doing, act: null }, 10.12)).toEqual({ ...doing, act: null });
  });

  it('hands back to the stance when it ends, and holds the last three', () => {
    for (const act of ACTS) {
      const after = at(act, actLength(act) + 500);
      if (act === 'cheer') expect(after.frame).toBe('windup');
      else if (act === 'kneel') expect(after.crouch).toBe(8);
      else expect([after.x, after.y, after.frame], act).toEqual([0, 0, 'stand']);
    }
  });

  it('still: exactly the plain drawing, for the disintegration that draws the boss', () => {
    for (const p of over('still', 2000)) expect(p).toEqual({ ...STILL, frame: 'stand', rush: 0 });
  });

  it('never sinks the feet into the floor, and bends no further than the sprites can take', () => {
    for (const act of ACTS) {
      for (const p of over(act, actLength(act) + 100)) {
        expect(p.y, act).toBeLessThanOrEqual(0);
        expect(Math.abs(p.lean), act).toBeLessThanOrEqual(6);
        expect(p.crouch, act).toBeLessThanOrEqual(9);
      }
    }
  });

  it('with reduced motion starts at its blow and steps 16 px at most, without hops, waves or afterimages', () => {
    expect(at('attack', 0, { reducedMotion: true })).toMatchObject({ frame: 'strike', x: 16 });
    // A swing is on its way to the blow: with reduced motion the blow itself is shown.
    expect(at('claw', 0, { reducedMotion: true }).frame).toBe('strike');
    expect(at('smite', 0, { reducedMotion: true }).frame).toBe('strike');
    expect(at('claw', 0, { reducedMotion: true }).x).toBe(16);
    expect(at('kneel', 0, { reducedMotion: true }).crouch).toBe(9);
    for (const act of ACTS) {
      for (const p of over(act, actLength(act) + 100, { reducedMotion: true })) {
        expect(Math.abs(p.x), act).toBeLessThanOrEqual(16);
        expect([p.y, p.sway, p.rush, p.blink], act).toEqual([0, 0, 0, false]);
      }
    }
  });
});
