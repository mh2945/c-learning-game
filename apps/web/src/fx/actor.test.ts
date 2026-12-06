import { describe, expect, it } from 'vitest';
import { CAPE_ROWS, HERO_PAL, HERO_ROWS, heroSprite } from '../art/sprites.ts';
import { actorFromSprite, drawActorPixels, packColor } from './actor.ts';
import { createFrame } from './pixelfx.ts';

/** '#ff0000' as pixelfx packs it: R in the low byte, opaque alpha in the high one. */
const RED = 0xff0000ff;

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
    const { rows, pal } = heroSprite([]);
    expect(rows).toEqual(HERO_ROWS);
    expect(pal).toEqual(HERO_PAL);
    const hero = actorFromSprite(rows, pal);
    expect(hero).toMatchObject({ w: 24, h: 38, x: -12, y: -38, chest: [0, -26] });
  });

  it('wears the red cape when the save has it, and ignores cosmetics it cannot draw', () => {
    expect(CAPE_ROWS).toHaveLength(HERO_ROWS.length);
    expect(CAPE_ROWS.every((row) => row.length === 24)).toBe(true);
    const plain = heroSprite([]);
    const base = actorFromSprite(plain.rows, plain.pal);
    const caped = heroSprite(['cape-red']);
    const capedActor = actorFromSprite(caped.rows, caped.pal);
    expect(caped.rows).not.toEqual(HERO_ROWS);
    const cells = (data: Uint8Array): number => data.filter((cell) => cell === 1).length;
    expect(cells(capedActor.mask.data)).toBeGreaterThan(cells(base.mask.data));
    expect(heroSprite(['hat-unknown']).rows).toEqual(HERO_ROWS);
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
