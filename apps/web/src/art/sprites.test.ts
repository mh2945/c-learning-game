import { FACTION_IDS, type BossId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { actorFromSprite } from '../fx/actor.ts';
import { BOSS_SPRITES, CAPE_ROWS, bossSprite, heroSprite } from './sprites.ts';

/** A boss that has no drawing of its own yet. */
const UNDRAWN = 'c07-boss' as BossId;

/** How many cells of a drawing are filled. */
const filled = (rows: readonly string[]): number => rows.join('').replaceAll('.', '').length;

describe('heroSprite', () => {
  it('falls back to the mudang hero without a faction', () => {
    expect(heroSprite(null, [])).toEqual(heroSprite('mudang', []));
    expect(heroSprite(null, ['cape-red'])).toEqual(heroSprite('mudang', ['cape-red']));
  });

  it('fits the cape on every hero', () => {
    expect(CAPE_ROWS).toHaveLength(38);
    expect(CAPE_ROWS.every((row) => row.length === 24)).toBe(true);
    for (const faction of FACTION_IDS) {
      const plain = heroSprite(faction, []);
      const caped = heroSprite(faction, ['cape-red']);
      expect(caped.rows).not.toEqual(plain.rows);
      // The cape hangs outside the body as well as over it.
      expect(filled(caped.rows)).toBeGreaterThan(filled(plain.rows));
      expect(() => actorFromSprite(caped.rows, caped.pal)).not.toThrow();
      // The cape's colours never recolour the hero's own cells.
      for (const [key, colour] of Object.entries(plain.pal)) expect(caped.pal[key]).toBe(colour);
      // A cosmetic this art cannot draw changes nothing.
      expect(heroSprite(faction, ['hat-unknown'])).toEqual(plain);
    }
  });

  it('hands out copies, so a caller cannot change the drawing', () => {
    const first = heroSprite('sorim', []);
    first.rows[0] = 'x';
    first.pal['k'] = '#000000';
    expect(heroSprite('sorim', [])).not.toEqual(first);
  });
});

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
