import type { BossId, FactionId } from '@clg/core';
import * as C01 from './bosses/c01.ts';
import * as C02 from './bosses/c02.ts';
import * as C03 from './bosses/c03.ts';
import * as C04 from './bosses/c04.ts';
import * as C05 from './bosses/c05.ts';
import * as C06 from './bosses/c06.ts';
import { HEROES } from './heroes.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

const EMPTY_ROW = '........................';

/**
 * The red cape (붉은 피풍의), the size of a hero, with only the cape's cells filled. It fits every hero in
 * `HEROES`, as they share the stock body's shoulder line (from the near shoulder at x 4): fastened with a gold
 * clasp at the neck, it lies over the near shoulder and falls behind the back (left, as the heroes face right)
 * to the shins. Laid over the hero, its cells win, so it covers whatever of the hero it overlaps: each hero's
 * scarf tail, which flies back inside the cape's cells, and the near shoulder's steel (무당's and 소림's
 * pauldrons, the plate of 마교's machine arm). The scarf wound at the neck stays in sight beside the clasp,
 * 마교's short spiky hair stays above the cape's rows, and 마교's forearm and hand stay clear of it.
 */
export const CAPE_ROWS: readonly string[] = [
  ...Array.from({ length: 16 }, () => EMPTY_ROW),
  '...kqqqqqY..............',
  '..kEqqqqQk..............',
  '.kEqqqQQkk..............',
  'kEqqQk..................',
  ...Array.from({ length: 7 }, () => 'kEqQk...................'),
  ...Array.from({ length: 4 }, () => 'kqqQk...................'),
  'kqQQk...................',
  'kqQQk...................',
  'kQQQQk..................',
  'kkkkkkk.................',
  ...Array.from({ length: 3 }, () => EMPTY_ROW),
];

/** The cape's colours, under keys no hero uses, so laying it over never recolours the hero. */
const CAPE_PAL: Readonly<Record<string, string>> = {
  E: '#D9584A', // cape, lit
  q: '#A82A20', // cape (인주)
  Q: '#74201A', // cape folds and hem
  Y: '#E7B743', // clasp (금박)
};

/** What each cosmetic is called on screen. A cosmetic missing here is shown by its id. */
export const COSMETIC_NAMES: Record<string, string> = { 'cape-red': '붉은 피풍의' };

/** `top` laid over `base`, cell by cell: a filled cell of `top` wins. */
function overlay(base: readonly string[], top: readonly string[]): string[] {
  return base.map((row, y) => {
    const over = top[y] ?? '';
    return [...row]
      .map((cell, x) => {
        const upper = over[x] ?? '.';
        return upper === '.' ? cell : upper;
      })
      .join('');
  });
}

/**
 * The hero as the save dresses them: the faction's drawing (no faction yet, as in a save from before
 * factions: 무당's). The save has no "worn" field, so every owned cosmetic this art can draw is worn:
 * `cape-red` adds the cape; other ids change nothing (no cosmetics: the plain hero).
 */
export function heroSprite(faction: FactionId | null, cosmetics: readonly string[]): { rows: string[]; pal: Record<string, string> } {
  const hero = HEROES[faction ?? 'mudang'];
  if (cosmetics.includes('cape-red')) return { rows: overlay(hero.rows, CAPE_ROWS), pal: { ...hero.pal, ...CAPE_PAL } };
  return { rows: [...hero.rows], pal: { ...hero.pal } };
}

/**
 * Each boss's drawing, by boss id: the six fighters of 혼돈문, one module each (bosses/c0N.ts), 40 x 38 and
 * facing left at the hero. 무성객, 허상수, 역산마, 잔류객, 쌍갈래 검마 and the sect's master 윤회마군.
 */
export const BOSS_SPRITES: Readonly<Record<BossId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  'c01-boss': { rows: C01.ROWS, pal: C01.PAL },
  'c02-boss': { rows: C02.ROWS, pal: C02.PAL },
  'c03-boss': { rows: C03.ROWS, pal: C03.PAL },
  'c04-boss': { rows: C04.ROWS, pal: C04.PAL },
  'c05-boss': { rows: C05.ROWS, pal: C05.PAL },
  'c06-boss': { rows: C06.ROWS, pal: C06.PAL },
};

/** The boss's drawing; a boss with none of its own yet (the later chapters') is drawn as 무성객, the chapter 1 boss. */
export function bossSprite(id: BossId): { rows: string[]; pal: Record<string, string> } {
  const sprite = Object.hasOwn(BOSS_SPRITES, id) ? BOSS_SPRITES[id] : undefined;
  const { rows, pal } = sprite ?? { rows: C01.ROWS, pal: C01.PAL };
  return { rows: [...rows], pal: { ...pal } };
}
