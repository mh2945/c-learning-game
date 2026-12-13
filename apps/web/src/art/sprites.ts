import type { BossId, FactionId } from '@clg/core';
import * as C01 from './bosses/c01.ts';
import * as C02 from './bosses/c02.ts';
import * as C03 from './bosses/c03.ts';
import * as C04 from './bosses/c04.ts';
import * as C05 from './bosses/c05.ts';
import * as C06 from './bosses/c06.ts';
import * as C07 from './bosses/c07.ts';
import * as C08 from './bosses/c08.ts';
import * as C09 from './bosses/c09.ts';
import * as C10 from './bosses/c10.ts';
import * as C11 from './bosses/c11.ts';
import * as C12 from './bosses/c12.ts';
import * as C13 from './bosses/c13.ts';
import * as C14 from './bosses/c14.ts';
import * as C15 from './bosses/c15.ts';
import * as C16 from './bosses/c16.ts';
import * as C17 from './bosses/c17.ts';
import * as C18 from './bosses/c18.ts';
import * as C19 from './bosses/c19.ts';
import * as C20 from './bosses/c20.ts';
import * as C21 from './bosses/c21.ts';
import * as C22 from './bosses/c22.ts';
import * as CPP01 from './bosses/cpp01.ts';
import * as CPP02 from './bosses/cpp02.ts';
import * as CPP03 from './bosses/cpp03.ts';
import * as CPP04 from './bosses/cpp04.ts';
import * as CPP05 from './bosses/cpp05.ts';
import * as CPP06 from './bosses/cpp06.ts';
import { HEROES, SCARF_TAIL } from './heroes.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * The red cape (붉은 피풍의), the size of a hero, with only the cape's cells filled. It fits every hero in
 * `HEROES`, as they share one near shoulder (x 16 to 19, rows 20 to 22): fastened with a gold clasp beside the
 * scarf, it lies over the shoulder and flies back to the shins (left, as the heroes face right). Laid over the
 * hero, its cells win. The scarf's tail goes under it (`heroSprite`); the scarf at the neck stays in sight.
 */
export const CAPE_ROWS: readonly string[] = [
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '...............EqqY.........................',
  '.............EqqqqqY........................',
  '............EqqqqqqQ........................',
  '...........EqqqqqqQQ........................',
  '..........EqqqqqQQ..........................',
  '.........EqqqqqQQ...........................',
  '.........EqqqqqQ............................',
  '........EqqqqqQQ............................',
  '........EqqqqqQQ............................',
  '.......EqqqqqqQQ............................',
  '.......EqqqqqqQQ............................',
  '......EqqqqqqqQQ............................',
  '......EqqqqqqqQQ............................',
  '......qqqQqqqQQQ............................',
  '......QQQ.QQQ.QQ............................',
  '............................................',
  '............................................',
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

/** A hero's rows without the scarf's flying tail, which a cape holds down. */
function withoutTail(rows: readonly string[]): string[] {
  const { top, bottom, right, keys } = SCARF_TAIL;
  return rows.map((row, y) => (y < top || y > bottom ? row : [...row].map((cell, x) => (x <= right && keys.includes(cell) ? '.' : cell)).join('')));
}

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
  if (cosmetics.includes('cape-red')) return { rows: overlay(withoutTail(hero.rows), CAPE_ROWS), pal: { ...hero.pal, ...CAPE_PAL } };
  return { rows: [...hero.rows], pal: { ...hero.pal } };
}

/** `rows` without the empty columns at their left and right, for a place with no room to spare. */
export function trimColumns(rows: readonly string[]): string[] {
  const used = rows.flatMap((row) => [...row].flatMap((cell, x) => (cell === '.' ? [] : [x])));
  const left = used.reduce((a, b) => Math.min(a, b), Infinity);
  const right = used.reduce((a, b) => Math.max(a, b), -Infinity);
  return rows.map((row) => (used.length === 0 ? '' : row.slice(left, right + 1)));
}

/**
 * Each boss's drawing, by boss id: one module each (bosses/<chapter>.ts), 40 x 38 and facing left at the hero. First the
 * six fighters of 혼돈문: 무성객, 허상수, 역산마, 잔류객, 쌍갈래 검마 and the sect's master 윤회마군. Then those of
 * 망각곡, part machine: 환면객, 월장귀, 분영마, 무주귀, 축지객, 무종가객, 범람마, 중경마,
 * 봉합사, 쌍혼자, 차용귀, 괴뢰사, 등롱행자, 대필귀, 파책객 and the valley's lord 백지신군. Then, from book 2 (C++), those of
 * 만상공방: 동명객, 잔영귀, 이거마, 개복사, 미완객, 공심쌍마.
 */
export const BOSS_SPRITES: Readonly<Record<BossId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  'c01-boss': { rows: C01.ROWS, pal: C01.PAL },
  'c02-boss': { rows: C02.ROWS, pal: C02.PAL },
  'c03-boss': { rows: C03.ROWS, pal: C03.PAL },
  'c04-boss': { rows: C04.ROWS, pal: C04.PAL },
  'c05-boss': { rows: C05.ROWS, pal: C05.PAL },
  'c06-boss': { rows: C06.ROWS, pal: C06.PAL },
  'c07-boss': { rows: C07.ROWS, pal: C07.PAL },
  'c08-boss': { rows: C08.ROWS, pal: C08.PAL },
  'c09-boss': { rows: C09.ROWS, pal: C09.PAL },
  'c10-boss': { rows: C10.ROWS, pal: C10.PAL },
  'c11-boss': { rows: C11.ROWS, pal: C11.PAL },
  'c12-boss': { rows: C12.ROWS, pal: C12.PAL },
  'c13-boss': { rows: C13.ROWS, pal: C13.PAL },
  'c14-boss': { rows: C14.ROWS, pal: C14.PAL },
  'c15-boss': { rows: C15.ROWS, pal: C15.PAL },
  'c16-boss': { rows: C16.ROWS, pal: C16.PAL },
  'c17-boss': { rows: C17.ROWS, pal: C17.PAL },
  'c18-boss': { rows: C18.ROWS, pal: C18.PAL },
  'c19-boss': { rows: C19.ROWS, pal: C19.PAL },
  'c20-boss': { rows: C20.ROWS, pal: C20.PAL },
  'c21-boss': { rows: C21.ROWS, pal: C21.PAL },
  'c22-boss': { rows: C22.ROWS, pal: C22.PAL },
  'cpp01-boss': { rows: CPP01.ROWS, pal: CPP01.PAL },
  'cpp02-boss': { rows: CPP02.ROWS, pal: CPP02.PAL },
  'cpp03-boss': { rows: CPP03.ROWS, pal: CPP03.PAL },
  'cpp04-boss': { rows: CPP04.ROWS, pal: CPP04.PAL },
  'cpp05-boss': { rows: CPP05.ROWS, pal: CPP05.PAL },
  'cpp06-boss': { rows: CPP06.ROWS, pal: CPP06.PAL },
};

/** The boss's drawing; a boss with none of its own yet (the later chapters') is drawn as 무성객, the chapter 1 boss. */
export function bossSprite(id: BossId): { rows: string[]; pal: Record<string, string> } {
  const sprite = Object.hasOwn(BOSS_SPRITES, id) ? BOSS_SPRITES[id] : undefined;
  const { rows, pal } = sprite ?? { rows: C01.ROWS, pal: C01.PAL };
  return { rows: [...rows], pal: { ...pal } };
}
