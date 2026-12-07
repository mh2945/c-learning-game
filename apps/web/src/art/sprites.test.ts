import { describe, expect, it } from 'vitest';
import { actorFromSprite } from '../fx/actor.ts';
import { BOSS_SPRITES, bossSprite } from './sprites.ts';

describe('bossSprite', () => {
  it("draws the first chapter's boss with its own drawing", () => {
    const own = BOSS_SPRITES['c01-boss'];
    expect(own).toBeDefined();
    expect(bossSprite('c01-boss')).toEqual(own);
  });

  it('draws a boss with no drawing of its own (a later chapter) with the default drawing (R11b)', () => {
    const fallback = bossSprite('c05-boss');
    expect(fallback).toEqual(BOSS_SPRITES['c01-boss']);
    // A name on Object.prototype is not a drawing either.
    expect(bossSprite('constructor')).toEqual(fallback);
    // It is a drawing the stage can use.
    expect(() => actorFromSprite(fallback.rows, fallback.pal)).not.toThrow();
  });

  it('hands out copies, so a caller cannot change the drawing', () => {
    const first = bossSprite('c05-boss');
    first.rows[0] = 'x';
    first.pal['k'] = '#000000';
    const again = bossSprite('c05-boss');
    expect(again.rows[0]).not.toBe('x');
    expect(again).toEqual(BOSS_SPRITES['c01-boss']);
  });
});
