import { FACTION_IDS, type BossId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { bossFigure, heroFigure } from '../art/frames.ts';
import { bossSprite } from '../art/sprites.ts';
import { actorFromSprite, packColor } from '../fx/actor.ts';
import { clearFrame, createFrame, type Frame } from '../fx/pixelfx.ts';
import { poseActor } from '../fx/pose.ts';
import { STAGE_LAYOUT } from './choreography.ts';
import { drawFighter, type Fighter } from './fighters.ts';
import { postureOf, type ActName } from './motion.ts';

const { width, height, groundY, heroX, bossX } = STAGE_LAYOUT;
const VERDIGRIS = packColor('#41E0A8');
const TRAIL = packColor('#2B8CE3');
/** The bosses whose blow is drawn (art/frames.ts). */
const DRAWN = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => `c${String(n).padStart(2, '0')}-boss`), 'cpp01-boss', 'cpp02-boss', 'cpp03-boss', 'cpp04-boss', 'cpp05-boss', 'cpp06-boss'] as BossId[];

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

  describe('the reflection in the wet floor', () => {
    /** The cells under the shadow's two rows, as [x, y]. */
    const mirrored = (frame: Frame): string[] =>
      [...frame.color].flatMap((c, i) => (c !== 0 && i >= (groundY + 2) * width ? [`${i % width},${Math.floor(i / width)}`] : []));

    it('shows the fighter upside down, see-through and shorter than it is', () => {
      const frame = drawn(hero(), 0);
      const cells = mirrored(frame);
      expect(cells.length).toBeGreaterThan(100);
      const rows = cells.map((at) => Number(at.split(',')[1]));
      expect(Math.max(...rows)).toBeLessThan(height);
      expect(Math.max(...rows) - groundY).toBeLessThan(26);
      expect(frame.color.subarray((groundY + 1) * width).every((c) => c >>> 24 < 255)).toBe(true);
    });

    it('ripples, but lies still with reduced motion', () => {
      const ripples = (reduced: boolean): number => new Set([0, 0.7, 1.4, 2.1].map((t) => mirrored(drawn(hero(), t, reduced)).join())).size;
      expect(ripples(false)).toBeGreaterThan(1);
      expect(ripples(true)).toBe(1);
    });
  });

  it('leaves see-through afterimages only while it rushes', () => {
    const ghosts = (t: number, reduced = false): number =>
      // Above the floor: the blade's own reflection has the trail's colour.
      drawn(hero('attack'), t, reduced).color.filter((c, i) => i < groundY * width && c !== 0 && c >>> 24 < 255 && (c & 0xffffff) === (TRAIL & 0xffffff)).length;
    expect(ghosts(0.19)).toBeGreaterThan(50);
    expect(ghosts(0.4)).toBe(0);
    expect(ghosts(0.19, true)).toBe(0);
  });

  it('shows the struck flash in two seal reds alone', () => {
    const body = drawn(hero('hurt', { flash: true }), 0.02);
    const opaque = new Set([...body.color].filter((c) => c >>> 24 === 255));
    expect([...opaque].sort()).toEqual([packColor('#4A1410'), packColor('#FF7A6B')].sort());
    expect(body.light.some((c) => (c & 0xffffff) !== 0), 'no glow under the flash').toBe(false);
  });

  it('flashes the dark cells dark and the light ones light, so the struck body still reads', () => {
    const two = actorFromSprite(['ab'], { a: '#2A2C41', b: '#E9E5EA' });
    const figure = { ...heroFigure('mudang', []), frames: { stand: two, windup: two, dash: two, swing: two, strike: two, kneel: two } };
    const { color } = drawn(hero(null, { figure, flash: true }), 0, true);
    expect([...color.filter((c) => c >>> 24 === 255)]).toEqual([packColor('#4A1410'), packColor('#FF7A6B')]);
  });

  it('lights the cells round a neon but never the neon itself, so each side keeps its own colour', () => {
    const boss = { ...hero(), figure: bossFigure('c01-boss' as BossId), spot: bossX };
    const { color, light } = drawn(boss, 0);
    expect(light.some((c) => (c & 0xffffff) !== 0)).toBe(true);
    color.forEach((c, i) => {
      if (c === VERDIGRIS) expect((light[i] ?? 0) & 0xffffff).toBe(0);
    });
  });

  it('spreads a neon four cells and no further', () => {
    const one = actorFromSprite(['n'], { n: '#41E0A8' });
    const figure = { ...bossFigure('c01-boss' as BossId), frames: { stand: one, windup: one, dash: one, swing: one, strike: one, kneel: one } };
    const { light, color } = drawn({ ...hero(), figure, spot: bossX }, 0, true);
    const at = color.indexOf(VERDIGRIS);
    const lit = (dx: number, dy: number): boolean => ((light[at + dy * width + dx] ?? 0) & 0xffffff) !== 0;
    expect(at).toBeGreaterThan(0);
    for (const d of [1, 2, 3, 4]) for (const [x, y] of [[d, 0], [-d, 0], [0, -d]] as const) expect(lit(x, y), `${x},${y}`).toBe(true);
    for (const [x, y] of [[5, 0], [-5, 0], [0, -5], [3, -2]] as const) expect(lit(x, y), `${x},${y}`).toBe(false);
  });

  it('never takes a hand or a weapon off the body it belongs to, at any moment of any act', () => {
    /** How many separate pieces a picture is in, corners joined: a hand, a foot, a weapon, not a stray cell of cloth. */
    const pieces = ({ pixels, w }: { pixels: Uint32Array; w: number }, ignored: ReadonlySet<number>): number => {
      const left = new Set([...pixels.keys()].filter((i) => pixels[i] !== 0 && !ignored.has(pixels[i] ?? 0)));
      let count = 0;
      for (const start of left) {
        const piece = [start];
        left.delete(start);
        for (const i of piece) {
          for (const dy of [-w, 0, w]) for (const dx of [-1, 0, 1]) if (left.delete(i + dy + dx)) piece.push(i + dy + dx);
        }
        if (piece.length >= 6) count++;
      }
      return count;
    };
    // 분영마's double is broken lines of light, with no joints to keep. The palm that strikes is in one piece.
    const light = new Set(['#41E0A8', '#D8FFEF', '#2E9474', '#2A6657'].map(packColor));
    // 잔영귀's old outline is what shows past him of a line that ran on behind: only he himself must hold together.
    const old = new Set(['#6370BC', '#4B5698'].map(packColor));
    const heroActs: (ActName | null)[] = [null, 'attack', 'attackBlocked', 'hurt', 'smite', 'fizzle', 'cheer', 'kneel'];
    const bossActs: (ActName | null)[] = [null, 'claw', 'hurt', 'guard', 'smitten'];
    const cast = [
      ...FACTION_IDS.map((who) => ({ who: who as string, figure: heroFigure(who, []), spot: heroX, acts: heroActs })),
      ...DRAWN.map((id) => ({ who: id as string, figure: bossFigure(id), spot: bossX, acts: bossActs })),
    ];
    const apart: string[] = [];
    for (const { who, figure, spot, acts } of cast) {
      // Acts pass through the same postures: each is looked at once.
      const seen = new Set<string>();
      for (const act of acts) {
        // A boss is never on guard: only the hero's questions are.
        for (const stance of spot === heroX ? (['idle', 'ready'] as const) : (['idle'] as const)) {
          for (let t = 0; t < 1.4; t += 1 / 60) {
            // The cloth's wave may throw off a cell of its own; the body under it is what is looked at.
            const held = { ...postureOf({ stance, act, since: 0 }, t, { reducedMotion: false }), sway: 0 };
            const key = [held.frame, Math.round(held.crouch), Math.round(held.lean * 4), Math.round(held.reach)].join();
            if (seen.has(key)) continue;
            seen.add(key);
            const drawing = figure.frames[held.frame];
            const ignored = who === 'cpp02-boss' ? old : who === 'c09-boss' && held.frame === 'stand' ? light : new Set<number>();
            if (pieces(poseActor(drawing, figure.rig, held), ignored) > pieces(drawing, ignored)) apart.push(`${who} ${act ?? stance} ${held.frame} at ${t.toFixed(2)} s, sunk ${held.crouch.toFixed(1)}`);
          }
        }
      }
    }
    expect(apart).toEqual([]);
    // Every posture of every fighter: three seconds on an idle machine, over five on a busy one, and more with each boss.
  }, 30_000);

  it('never crosses the eyes of a boss with the arm it strikes with, at any moment of the blow', () => {
    for (const id of DRAWN) {
      const { frames, rig } = bossFigure(id);
      const colour = packColor(bossSprite(id).pal['e'] ?? '');
      const eyes = ({ pixels }: { pixels: Uint32Array }): number => pixels.filter((c) => c === colour).length;
      for (let t = 0; t < 1.1; t += 1 / 120) {
        const held = { ...postureOf({ stance: 'idle', act: 'claw', since: 0 }, t, { reducedMotion: false }), sway: 0 };
        expect(eyes(poseActor(frames[held.frame], rig, held)), `${id} ${held.frame} at ${t.toFixed(3)} s`).toBe(eyes(frames[held.frame]));
      }
    }
  });

  it("never runs 봉합사's needles into the pins on the head, however far it leans into the rush", () => {
    const { frames, rig } = bossFigure('c15-boss' as BossId);
    for (let t = 0; t < 1.1; t += 1 / 120) {
      const held = { ...postureOf({ stance: 'idle', act: 'claw', since: 0 }, t, { reducedMotion: false }), sway: 0 };
      const { under, ...drawing } = frames[held.frame];
      if (under === undefined) continue;
      const whole = poseActor(frames[held.frame], rig, held);
      const body = poseActor({ ...drawing, pixels: under, rigid: new Uint8Array(under.length) }, rig, held);
      // The face's lowest row is 15 of 38: what is over it is the head with its pins.
      const covered = [...body.pixels.keys()].filter((i) => {
        const [x, y] = [body.x + (i % body.w), body.y + Math.floor(i / body.w)];
        return y < 15 - rig.h && body.pixels[i] !== 0 && whole.pixels[(y - whole.y) * whole.w + x - whole.x] !== body.pixels[i];
      });
      expect(covered, `${held.frame} at ${t.toFixed(3)} s`).toEqual([]);
    }
  });

  it('keeps every act of every fighter on the stage', () => {
    const heroActs: ActName[] = ['attack', 'attackBlocked', 'hurt', 'smite', 'fizzle', 'cheer', 'kneel'];
    const bossActs: ActName[] = ['claw', 'hurt', 'guard', 'smitten'];
    const cast = [
      ...FACTION_IDS.map((who) => ({ who: who as string, figure: heroFigure(who, ['cape-red']), spot: heroX, acts: heroActs })),
      ...DRAWN.map((id) => ({ who: id as string, figure: bossFigure(id), spot: bossX, acts: bossActs })),
    ];
    // The cells of the top row and of both side columns: only these are read, as hundreds of pictures are drawn.
    const edge = [
      ...Array.from({ length: width }, (_, x) => x),
      ...Array.from({ length: height }, (_, y) => [y * width, y * width + width - 1]).flat(),
    ];
    for (const { who, figure, spot, acts } of cast) {
      for (const act of acts) {
        for (let t = 0; t < 1.3; t += 0.1) {
          const { color } = drawn(hero(act, { figure, spot }), t);
          expect(edge.every((i) => color[i] === 0), `${who} ${act} ${t}`).toBe(true);
        }
      }
    }
    // Nearly 600 pictures: a second on an idle machine, five on a busy one.
  }, 30_000);
});
