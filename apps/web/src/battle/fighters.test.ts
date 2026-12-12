import { FACTION_IDS, type BossId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { bossFigure, heroFigure } from '../art/frames.ts';
import { packColor } from '../fx/actor.ts';
import { clearFrame, createFrame, type Frame } from '../fx/pixelfx.ts';
import { STAGE_LAYOUT } from './choreography.ts';
import { drawFighter, type Fighter } from './fighters.ts';
import type { ActName } from './motion.ts';

const { width, height, groundY, heroX, bossX } = STAGE_LAYOUT;
const VERDIGRIS = packColor('#41E0A8');
const TRAIL = packColor('#2B8CE3');

const hero = (act: ActName | null = null, over: Partial<Fighter> = {}): Fighter => ({
  figure: heroFigure('mudang', []),
  doing: { stance: 'idle', act, since: 0 },
  spot: heroX,
  trail: TRAIL,
  flash: false,
  beat: 0,
  ...over,
});

function drawn(fighter: Fighter, now: number, reducedMotion = false): Frame {
  const frame = clearFrame(createFrame(width, height));
  drawFighter(frame, fighter, now, { floorY: groundY, reducedMotion });
  return frame;
}
const count = (frame: Frame, colour: (c: number) => boolean): number => frame.color.filter((c) => c !== 0 && colour(c)).length;

describe('drawFighter', () => {
  it('moves an idle fighter by itself, and not at all with reduced motion', () => {
    const pictures = (reduced: boolean): number => new Set([0, 0.4, 0.8, 1.2].map((t) => drawn(hero(), t, reduced).color.join())).size;
    expect(pictures(false)).toBeGreaterThan(2);
    expect(pictures(true)).toBe(1);
  });

  it('stands a fighter on a see-through shadow on the floor', () => {
    const { color } = drawn(hero(), 0);
    const floor = [...color.subarray(groundY * width, (groundY + 1) * width)].filter((c) => c !== 0);
    expect(floor.some((c) => c >>> 24 < 255)).toBe(true);
  });

  it('leaves see-through afterimages only while it rushes', () => {
    const ghosts = (t: number, reduced = false): number =>
      count(drawn(hero('attack'), t, reduced), (c) => c >>> 24 < 255 && (c & 0xffffff) === (TRAIL & 0xffffff));
    expect(ghosts(0.19)).toBeGreaterThan(50);
    expect(ghosts(0.4)).toBe(0);
    expect(ghosts(0.19, true)).toBe(0);
  });

  it('shows the struck flash in two seal reds alone', () => {
    const body = drawn(hero('hurt', { flash: true }), 0.02);
    const opaque = new Set([...body.color].filter((c) => c >>> 24 === 255));
    expect([...opaque].sort()).toEqual([packColor('#4A1410'), packColor('#FF7A6B'), packColor('#4A5366')].sort());
    expect(body.light.some((c) => (c & 0xffffff) !== 0), 'no glow under the flash').toBe(false);
  });

  it('lights the cells round a neon but never the neon itself, so each side keeps its own colour', () => {
    const boss = { ...hero(), figure: bossFigure('c01-boss' as BossId), spot: bossX };
    const { color, light } = drawn(boss, 0);
    expect(light.some((c) => (c & 0xffffff) !== 0)).toBe(true);
    color.forEach((c, i) => {
      if (c === VERDIGRIS) expect((light[i] ?? 0) & 0xffffff).toBe(0);
    });
  });

  it('keeps every act of every fighter on the stage', () => {
    const heroActs: ActName[] = ['attack', 'attackBlocked', 'hurt', 'smite', 'fizzle', 'cheer', 'kneel'];
    const bossActs: ActName[] = ['claw', 'hurt', 'guard', 'smitten'];
    const cast = [
      ...FACTION_IDS.map((who) => ({ who: who as string, figure: heroFigure(who, ['cape-red']), spot: heroX, acts: heroActs })),
      ...[1, 2, 3, 4, 5, 6].map((n) => ({ who: `c0${n}`, figure: bossFigure(`c0${n}-boss` as BossId), spot: bossX, acts: bossActs })),
    ];
    for (const { who, figure, spot, acts } of cast) {
      for (const act of acts) {
        for (let t = 0; t < 1.3; t += 0.1) {
          const { color } = drawn(hero(act, { figure, spot }), t);
          const edge = [...color.filter((_, i) => i % width === 0 || i % width === width - 1 || i < width)];
          expect(edge.every((c) => c === 0), `${who} ${act} ${t}`).toBe(true);
        }
      }
    }
  });
});
