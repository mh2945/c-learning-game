import { FACTION_IDS, type FactionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { HEROES } from '../art/heroes.ts';
import { CAPE_ROWS, heroSprite } from '../art/sprites.ts';
import { actorFromSprite, drawActorPixels, packColor } from './actor.ts';
import { createFrame } from './pixelfx.ts';

/** '#ff0000' as pixelfx packs it: R in the low byte, opaque alpha in the high one. */
const RED = 0xff0000ff;

/** The stock body's last row: the outline under both shoes, which every hero stands on. */
const STOCK_FEET = '.......kkkk..kkkk.......';

/** The stock body's shoulder line: row 16, the body's first row under the chin, where the cape's mantle sits. */
const SHOULDER_ROW = 16;

/**
 * The outer extent of each hero's shoulder line: its leftmost and rightmost filled cells. The left edge is the
 * stock body's near shoulder, x 4, which the cape's mantle rests on; the right edge is the stock body's far
 * shoulder, x 19, or for 소림 the staff held beside it. What lies between (the scarf, a pauldron) may change.
 */
const SHOULDER_EXTENT: Readonly<Record<FactionId, readonly [number, number]>> = {
  mudang: [4, 19],
  sorim: [4, 22],
  magyo: [4, 19],
};

/** A row's leftmost and rightmost filled cells. */
function extent(row: string): [number, number] {
  const cells = [...row];
  return [cells.findIndex((cell) => cell !== '.'), cells.findLastIndex((cell) => cell !== '.')];
}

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
  it('is 24 x 38 like the 2x stock actor, with its chest where pixelfx expects it', () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = heroSprite(faction, []);
      expect(rows).toEqual(HEROES[faction].rows);
      expect(pal).toEqual(HEROES[faction].pal);
      const hero = actorFromSprite(rows, pal);
      expect(hero).toMatchObject({ w: 24, h: 38, x: -12, y: -38, chest: [0, -26] });
    }
  });

  it('draws three heroes on the stock body', () => {
    const drawn = FACTION_IDS.map((faction) => {
      const { rows, pal } = HEROES[faction];
      expect(rows).toHaveLength(38);
      for (const row of rows) expect(row).toHaveLength(24);
      // The feet stand where the stock body's do, so the stage, the level-up and the cape still fit.
      const feet = rows.findLastIndex((row) => /[^.]/.test(row));
      expect(feet).toBe(37);
      expect(rows[feet]).toBe(STOCK_FEET);
      // Every key has a colour: the stage can use the drawing.
      expect(() => actorFromSprite(rows, pal)).not.toThrow();
      return rows;
    });
    // No two factions share a drawing.
    drawn.forEach((rows, i) => {
      drawn.slice(i + 1).forEach((other) => expect(rows).not.toEqual(other));
    });
  });

  it('keeps the stock shoulder line', () => {
    for (const faction of FACTION_IDS) {
      const row = HEROES[faction].rows[SHOULDER_ROW] ?? '';
      // The shoulder line keeps the stock body's outer extent, so the one cape overlay still fits, even with a
      // scarf across it.
      const [left, right] = extent(row);
      expect([left, right], faction).toEqual(SHOULDER_EXTENT[faction]);
      // The near shoulder lies under the cape's mantle: the cape rests on it rather than in the air beside it.
      expect(CAPE_ROWS[SHOULDER_ROW]?.[left], faction).not.toBe('.');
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
