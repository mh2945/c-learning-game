import { FACTION_IDS } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { HERO_GRID, HEROES, SCARF_TAIL } from '../art/heroes.ts';
import { CAPE_ROWS, heroSprite } from '../art/sprites.ts';
import { actorFromSprite, drawActorPixels, packColor } from './actor.ts';
import { createFrame } from './pixelfx.ts';

/** '#ff0000' as pixelfx packs it: R in the low byte, opaque alpha in the high one. */
const RED = 0xff0000ff;

/** A row's filled columns. */
const filled = (row: string): number[] => [...row].flatMap((cell, x) => (cell === '.' ? [] : [x]));

describe('actorFromSprite', () => {
  it('stands a sprite on its feet at the origin, like the pixelfx stock actor', () => {
    const actor = actorFromSprite(['.a.', 'aaa'], { a: '#ff0000' });
    expect(actor).toMatchObject({ w: 3, h: 2, x: -1, y: -2, k: 2, head: [0, -2], chest: [0, -1] });
    expect(actor.mask).toMatchObject({ w: 3, h: 2 });
    expect([...actor.mask.data]).toEqual([0, 1, 0, 1, 1, 1]);
    expect(actor.mask.data.filter((cell) => cell === 1)).toHaveLength(4);
    expect([...actor.pixels]).toEqual([0, RED, 0, RED, RED, RED]);
  });

  it('reads three-digit colours too', () => {
    expect(actorFromSprite(['a'], { a: '#f00' }).pixels[0]).toBe(RED);
  });

  it('rejects ragged rows and colour keys the palette lacks', () => {
    expect(() => actorFromSprite(['aa', 'a'], { a: '#ff0000' })).toThrow(RangeError);
    expect(() => actorFromSprite(['ab'], { a: '#ff0000' })).toThrow(RangeError);
    expect(() => actorFromSprite([], {})).toThrow(RangeError);
  });
});

describe('hero sprite', () => {
  it('is 44 x 35, its feet under the middle column', () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = heroSprite(faction, []);
      expect(rows).toEqual(HEROES[faction].rows);
      expect(pal).toEqual(HEROES[faction].pal);
      expect(rows).toHaveLength(HERO_GRID.h);
      for (const row of rows) expect(row).toHaveLength(HERO_GRID.w);
      expect(actorFromSprite(rows, pal)).toMatchObject({ w: 44, h: 35, x: -22, y: -35, chest: [0, -24] });
    }
  });

  it('stands every hero 32 cells tall on the same two boots', () => {
    const boots = FACTION_IDS.map((faction) => {
      const { rows } = HEROES[faction];
      // The last row, without 소림's staff beside the boots.
      const soles = filled(rows[HERO_GRID.h - 1] ?? '').filter((x) => x < 30);
      const middle = ((soles[0] ?? 0) + (soles.at(-1) ?? 0) + 1) / 2;
      expect(Math.abs(middle - HERO_GRID.w / 2), faction).toBeLessThanOrEqual(0.5);
      // Over the body's 32 rows only 소림's staff rises.
      const above = rows.slice(0, HERO_GRID.h - 32).flatMap(filled);
      expect(above.every((x) => faction === 'sorim' && x >= 30), faction).toBe(true);
      return soles;
    });
    expect(boots[1]).toEqual(boots[0]);
    expect(boots[2]).toEqual(boots[0]);
  });

  it('draws three different heroes', () => {
    expect(new Set(FACTION_IDS.map((faction) => HEROES[faction].rows.join())).size).toBe(3);
  });

  it("keeps every near shoulder under the cape's mantle", () => {
    for (const faction of FACTION_IDS) {
      const row = HEROES[faction].rows[HERO_GRID.shoulder] ?? '';
      const mantle = filled(CAPE_ROWS[HERO_GRID.shoulder] ?? '');
      // The shoulder's plate, not the scarf's tail beside it: the cape rests on it, not in the air.
      for (const x of [16, 17, 18, 19]) {
        expect(`.${SCARF_TAIL.keys}`, `${faction} shoulder at ${x}`).not.toContain(row[x]);
        expect(mantle, `cape at ${x}`).toContain(x);
      }
    }
  });
});

describe('drawActorPixels', () => {
  it("draws the actor's coloured cells with its feet at a point, clipped to the frame", () => {
    const frame = createFrame(4, 3);
    const actor = actorFromSprite(['.a.', 'aaa'], { a: '#ff0000' });
    drawActorPixels(frame, actor, 1, 3);
    // Feet at (1, 3): the actor covers x 0..2, y 1..2.
    expect([...frame.color]).toEqual([0, 0, 0, 0, 0, RED, 0, 0, RED, RED, RED, 0]);
    expect([...frame.light].every((v) => v === 0)).toBe(true);

    const corner = createFrame(2, 2);
    drawActorPixels(corner, actor, 0, 1);
    expect([...corner.color]).toEqual([RED, RED, 0, 0]);
  });

  it('rings the silhouette with a 1px outline when asked', () => {
    const RIM = packColor('#4a5366');
    const frame = createFrame(5, 3);
    drawActorPixels(frame, actorFromSprite(['a'], { a: '#ff0000' }), 2, 2, { outline: RIM });
    // One cell at (2, 1); the rim is its four neighbours, not the diagonals.
    expect([...frame.color]).toEqual([0, 0, RIM, 0, 0, 0, RIM, RED, RIM, 0, 0, 0, RIM, 0, 0]);
  });
});
