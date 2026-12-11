import type { BossId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { actorFromSprite } from '../fx/actor.ts';
import { BOSS_SPRITES, bossSprite } from './sprites.ts';

/** A boss that has no drawing of its own yet. */
const UNDRAWN = 'c07-boss' as BossId;

describe('bossSprite', () => {
  it("draws the first chapter's boss with its own drawing", () => {
    const own = BOSS_SPRITES['c01-boss'];
    expect(own).toBeDefined();
    expect(bossSprite('c01-boss')).toEqual(own);
  });

  it("draws every chapter's boss with its own drawing", () => {
    const ids = ['c01-boss', 'c02-boss', 'c03-boss', 'c04-boss', 'c05-boss', 'c06-boss'] as const;
    const drawn = ids.map((id) => {
      const sprite = bossSprite(id);
      expect(sprite).toEqual(BOSS_SPRITES[id]);
      // 40 x 38 like 먹물 도깨비, so the stage places every boss alike.
      expect(sprite.rows).toHaveLength(38);
      for (const row of sprite.rows) expect(row).toHaveLength(40);
      // Every key has a colour: the stage can use the drawing.
      expect(() => actorFromSprite(sprite.rows, sprite.pal)).not.toThrow();
      return sprite.rows;
    });
    // No two bosses share a drawing.
    drawn.forEach((rows, i) => {
      drawn.slice(i + 1).forEach((other) => expect(rows).not.toEqual(other));
    });
  });

  it('draws a boss with no drawing of its own (a later chapter) with the default drawing (R11b)', () => {
    const fallback = bossSprite(UNDRAWN);
    expect(fallback).toEqual(BOSS_SPRITES['c01-boss']);
    // A name on Object.prototype is not a drawing either.
    expect(bossSprite('constructor')).toEqual(fallback);
    // It is a drawing the stage can use.
    expect(() => actorFromSprite(fallback.rows, fallback.pal)).not.toThrow();
  });

  it('hands out copies, so a caller cannot change the drawing', () => {
    const first = bossSprite(UNDRAWN);
    first.rows[0] = 'x';
    first.pal['k'] = '#000000';
    const again = bossSprite(UNDRAWN);
    expect(again.rows[0]).not.toBe('x');
    expect(again).toEqual(BOSS_SPRITES['c01-boss']);
  });
});
