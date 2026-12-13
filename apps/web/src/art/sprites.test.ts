import { FACTION_IDS, type BossId, type FactionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { actorFromSprite } from '../fx/actor.ts';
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
import { HERO_GRID, HEROES } from './heroes.ts';
import { BOSS_SPRITES, CAPE_ROWS, bossSprite, heroSprite, trimColumns } from './sprites.ts';

/** A boss that has no drawing of its own: a chapter the book does not have. */
const UNDRAWN = 'c99-boss' as BossId;

/** The bosses of 혼돈문 (chapters 1 to 6), each drawn in its own module. */
const CHAOS_MODULES = { 'c01-boss': C01, 'c02-boss': C02, 'c03-boss': C03, 'c04-boss': C04, 'c05-boss': C05, 'c06-boss': C06 };
/** The bosses of 망각곡 (from chapter 7), each drawn in its own module. */
const VALLEY_MODULES = {
  'c07-boss': C07,
  'c08-boss': C08,
  'c09-boss': C09,
  'c10-boss': C10,
  'c11-boss': C11,
  'c12-boss': C12,
  'c13-boss': C13,
  'c14-boss': C14,
  'c15-boss': C15,
  'c16-boss': C16,
  'c17-boss': C17,
  'c18-boss': C18,
  'c19-boss': C19,
  'c20-boss': C20,
  'c21-boss': C21,
  'c22-boss': C22,
};
/** The bosses of 만상공방 (book 2, C++), each drawn in its own module. */
const WORKS_MODULES = { 'cpp01-boss': CPP01, 'cpp02-boss': CPP02, 'cpp03-boss': CPP03, 'cpp04-boss': CPP04, 'cpp05-boss': CPP05, 'cpp06-boss': CPP06 };
const BOSS_MODULES = { ...CHAOS_MODULES, ...VALLEY_MODULES, ...WORKS_MODULES };

type ChaosKey = keyof typeof CHAOS_MODULES;

const CHAOS_IDS = Object.keys(CHAOS_MODULES) as ChaosKey[];
const VALLEY_IDS = Object.keys(VALLEY_MODULES) as (keyof typeof VALLEY_MODULES)[];
const WORKS_IDS = Object.keys(WORKS_MODULES) as (keyof typeof WORKS_MODULES)[];
/** Every boss drawn so far. */
const BOSS_IDS = [...CHAOS_IDS, ...VALLEY_IDS, ...WORKS_IDS];

/** The bosses' verdigris neon (direction §11.1): the light in 혼돈문's knot and in 망각곡's strip. */
const KNOT_NEON = '#41E0A8';

/** The verdigris cloth of 혼돈문's knot, lit, plain and shaded (녹청, direction §2 and §12.3). */
const KNOT_CLOTH = ['#3E8C6E', '#256A52', '#18473A'];

/**
 * Each boss's waist: the rows of its sash or belt with two to spare either way, where 혼돈문's knot is tied.
 * A band, not a cell, so a redraw may move the knot a row or two.
 */
const WAIST_ROWS: Readonly<Record<ChaosKey, readonly [number, number]>> = {
  'c01-boss': [21, 26], // the verdigris sash, rows 23-24
  'c02-boss': [21, 26], // the verdigris sash, rows 23-24
  'c03-boss': [20, 26], // the belt of cables, rows 22-24
  'c04-boss': [22, 27], // the verdigris sash, rows 24-25
  'c05-boss': [20, 26], // the ink belt and the knot under it, rows 22-24
  'c06-boss': [22, 27], // the verdigris sash, rows 24-25
};

/**
 * The knot lights at the waist, as [x, y]: each a `KNOT_NEON` cell within `waist` whose four neighbours are all
 * the knot's verdigris cloth, a light tied inside the knot. The bosses' other verdigris lights (a blade's
 * edge, shards, abacus beads, a hat's rim, a drop, a ring's studs, a lining's line) are never wrapped so.
 */
function knotsAtWaist(
  rows: readonly string[],
  pal: Readonly<Record<string, string>>,
  [top, bottom]: readonly [number, number],
): [number, number][] {
  const colour = (x: number, y: number): string | undefined => {
    const key = rows[y]?.[x];
    return key === undefined || key === '.' ? undefined : pal[key]?.toUpperCase();
  };
  const knots: [number, number][] = [];
  for (let y = top; y <= bottom; y++) {
    for (let x = 0; x < (rows[y]?.length ?? 0); x++) {
      if (colour(x, y) !== KNOT_NEON) continue;
      const around = [colour(x - 1, y), colour(x + 1, y), colour(x, y - 1), colour(x, y + 1)];
      if (around.every((c) => c !== undefined && KNOT_CLOTH.includes(c))) knots.push([x, y]);
    }
  }
  return knots;
}

/** 망각곡's light strip (direction §13.5): the eight bits of a byte, the lost ones dark, set in steel. */
const STRIP_BITS = 8;
const STRIP_DARK = '#18473A';
const STEEL = ['#AAB2C0', '#6C7586', '#3A404F'];

/**
 * The light strips of a drawing, as the [x, y] of their first cell: exactly `STRIP_BITS` cells side by side in one row,
 * each lit (`KNOT_NEON`) or dark (`STRIP_DARK`) and at least two of each, with steel at both ends and all along
 * above and below. The steel keeps it apart from neon lines and from shaded cloth of the same colours.
 */
function lightStrips(rows: readonly string[], pal: Readonly<Record<string, string>>): [number, number][] {
  const colour = (x: number, y: number): string | undefined => pal[rows[y]?.[x] ?? '.']?.toUpperCase();
  const steel = (x: number, y: number): boolean => STEEL.includes(colour(x, y) ?? '');
  const strips: [number, number][] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const bits = Array.from({ length: STRIP_BITS }, (_, i) => x + i);
      const lit = bits.filter((at) => colour(at, y) === KNOT_NEON).length;
      const dark = bits.filter((at) => colour(at, y) === STRIP_DARK).length;
      if (lit < 2 || dark < 2 || lit + dark !== STRIP_BITS) continue;
      if (steel(x - 1, y) && steel(x + STRIP_BITS, y) && bits.every((at) => steel(at, y - 1) && steel(at, y + 1))) strips.push([x, y]);
    }
  });
  return strips;
}

/** 만상공방's owner's plate (direction §13.6): brass (b) round an empty slot (.) and the running lamp (L). */
const PLATE = ['bbbbbbbb', 'b....bLb', 'b....bLb', 'bbbbbbbb'];
const BRASS = ['#F8DC8C', '#D6A044', '#94662A', '#5E3D1C'];
const SLOT = '#100C0B';
/** The works' lime neon: theirs alone. */
const LIME = '#C6F24E';
/** The most cells of it a boss may light. */
const LIME_BUDGET = 40;

/** The owner's plates of a drawing, as the [x, y] of their top-left cell: every cell of `PLATE` in its place. */
function ownersPlates(rows: readonly string[], pal: Readonly<Record<string, string>>): [number, number][] {
  const colour = (x: number, y: number): string => pal[rows[y]?.[x] ?? '.']?.toUpperCase() ?? '';
  const fits = (cell: string, c: string): boolean => (cell === 'b' ? BRASS.includes(c) : c === (cell === 'L' ? LIME : SLOT));
  return rows.flatMap((row, y) =>
    [...row].flatMap((_, x): [number, number][] => (PLATE.every((line, j) => [...line].every((cell, i) => fits(cell, colour(x + i, y + j)))) ? [[x, y]] : [])),
  );
}

/** How many cells of a drawing are filled. */
const filled = (rows: readonly string[]): number => rows.join('').replaceAll('.', '').length;

/** The ink the old drawings were outlined with: the redrawn ones have no outline (direction §13). */
const INK = '#1F2430';

/** Each faction's neon and its deep step (direction §12.2): the light of its hero's cyber parts. */
const FACTION_NEON: Readonly<Record<FactionId, readonly string[]>> = {
  mudang: ['#6FC3FF', '#2B8CE3'],
  sorim: ['#FFB938', '#D26220'],
  magyo: ['#FF4A5C', '#C42A36'],
};

/** Each faction's scarf (direction §13), from the lit fold to the deepest. */
const FACTION_SCARF: Readonly<Record<FactionId, readonly string[]>> = {
  mudang: ['#7C79B4', '#57528F', '#3C386B'],
  sorim: ['#DFA14B', '#B87B35', '#87582B'],
  magyo: ['#B0454E', '#82303B', '#59212C'],
};

/** Each hero's neon family as direction §13 counts it: the deep step, the neon, a paler step, and last the white-hot core. */
const NEON_FAMILY: Readonly<Record<FactionId, readonly string[]>> = {
  mudang: ['#2B8CE3', '#6FC3FF', '#C3E7FC', '#F4F2EF'],
  sorim: ['#D26220', '#FFB938', '#FFE2A0', '#FFF6D8'],
  magyo: ['#C42A36', '#FF4A5C', '#FFE4E0'],
};

/** The most cells of its neon family a hero may light, and of its white-hot core (direction §13). */
const NEON_BUDGET = 40;
const CORE_BUDGET = 10;

/** The C언어 비급서 every hero carries at the far hip (direction §13): 3 x 3 cells under its strap, the gold C in the middle. */
const BOOK = { x: 25, y: 24, w: 3, h: 3, c: [26, 25], colour: '#D8A857' } as const;

/** 혼돈문's verdigris neon, and the verdigris glint 마교's hand had before it: the bosses' colour, never a hero's. */
const VERDIGRIS = ['#41E0A8', '#5FD3A8'];

/** The palette keys whose colour is `colour`, whatever the hex digits' case. */
const keysOf = (pal: Readonly<Record<string, string>>, colour: string): string[] =>
  Object.entries(pal)
    .filter(([, value]) => value.toUpperCase() === colour)
    .map(([key]) => key);

describe('the heroes', () => {
  it('gives every hero its faction neon', () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = HEROES[faction];
      for (const colour of FACTION_NEON[faction]) {
        const neon = keysOf(pal, colour);
        expect(neon, `${faction} ${colour}`).not.toHaveLength(0);
        // The neon is drawn, not only listed.
        for (const key of neon) expect(rows.join(''), `${faction} ${key}`).toContain(key);
      }
      // Each hero lights only its own faction's neon.
      for (const other of FACTION_IDS.filter((id) => id !== faction)) {
        for (const colour of FACTION_NEON[other]) {
          expect(keysOf(pal, colour), `${faction} has ${other}'s ${colour}`).toHaveLength(0);
        }
      }
    }
  });

  it('keeps its neon and its white-hot cells within the budget', () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = HEROES[faction];
      const family = NEON_FAMILY[faction];
      const colours = [...rows.join('')].map((key) => pal[key]?.toUpperCase());
      const lit = colours.filter((colour) => colour !== undefined && family.includes(colour));
      expect(lit.length, `${faction} neon cells`).toBeLessThanOrEqual(NEON_BUDGET);
      const core = colours.filter((colour) => colour === family.at(-1));
      expect(core.length, `${faction} white-hot cells`).toBeGreaterThan(0);
      expect(core.length, `${faction} white-hot cells`).toBeLessThanOrEqual(CORE_BUDGET);
    }
  });

  it('wears the faction scarf', () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = HEROES[faction];
      const [, mid] = FACTION_SCARF[faction];
      const scarf = keysOf(pal, mid ?? '');
      expect(scarf, faction).not.toHaveLength(0);
      // It is wound round the neck, under the chin and over the collar.
      const neck = rows.slice(17, 20).map((row) => row.slice(19, 27)).join('');
      expect(scarf.some((key) => neck.includes(key)), faction).toBe(true);
      // Its tail flies back behind the shoulder.
      const tail = rows.slice(16, 26).map((row) => row.slice(0, 12)).join('');
      expect(scarf.some((key) => tail.includes(key)), faction).toBe(true);
    }
  });

  it("hides the scarf's tail under the cape, and keeps the faction's colour at the neck", () => {
    for (const faction of FACTION_IDS) {
      const { rows, pal } = heroSprite(faction, ['cape-red']);
      const scarf = new Set(FACTION_SCARF[faction].flatMap((colour) => keysOf(pal, colour)));
      const left = rows.flatMap((row, y) => [...row.slice(0, 15)].flatMap((key, x) => (scarf.has(key) ? [`${x},${y}`] : [])));
      expect(left, faction).toEqual([]);
      expect([...rows.slice(17, 20).map((row) => row.slice(19, 27)).join('')].some((key) => scarf.has(key)), faction).toBe(true);
    }
  });

  it('is drawn without an ink outline', () => {
    for (const faction of FACTION_IDS) expect(keysOf(HEROES[faction].pal, INK), faction).toHaveLength(0);
  });

  it('carries the same 비급서 at the belt', () => {
    const books = FACTION_IDS.map((faction) => {
      const { rows, pal } = HEROES[faction];
      const [cx, cy] = BOOK.c;
      expect(pal[rows[cy]?.[cx] ?? '.']?.toUpperCase(), faction).toBe(BOOK.colour);
      // The block as colours, so the three heroes can name the keys as they like.
      return rows.slice(BOOK.y, BOOK.y + BOOK.h).map((row) =>
        [...row.slice(BOOK.x, BOOK.x + BOOK.w)].map((key) => pal[key]?.toUpperCase()).join(' '),
      );
    });
    for (const book of books.slice(1)) expect(book).toEqual(books[0]);
  });

  it('keeps 혼돈문 green off the heroes', () => {
    for (const faction of FACTION_IDS) {
      for (const cosmetics of [[], ['cape-red']]) {
        const { pal } = heroSprite(faction, cosmetics);
        for (const green of VERDIGRIS) expect(keysOf(pal, green), `${faction} ${green}`).toHaveLength(0);
      }
    }
  });
});

describe('heroSprite', () => {
  it('falls back to the mudang hero without a faction', () => {
    expect(heroSprite(null, [])).toEqual(heroSprite('mudang', []));
    expect(heroSprite(null, ['cape-red'])).toEqual(heroSprite('mudang', ['cape-red']));
  });

  it('fits the cape on every hero', () => {
    expect(CAPE_ROWS).toHaveLength(HERO_GRID.h);
    expect(CAPE_ROWS.every((row) => row.length === HERO_GRID.w)).toBe(true);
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

describe('trimColumns', () => {
  it('cuts the empty columns at both sides, and only those', () => {
    expect(trimColumns(['..a..', '.....', '.b.c.'])).toEqual(['.a.', '...', 'b.c']);
    expect(trimColumns(['ab', 'c.'])).toEqual(['ab', 'c.']);
  });

  it('gives a drawing with nothing in it no columns', () => {
    expect(trimColumns(['...', '...'])).toEqual(['', '']);
    expect(trimColumns([])).toEqual([]);
  });
});

describe('bossSprite', () => {
  it("draws every chapter's boss in its own module", () => {
    const drawn = BOSS_IDS.map((id) => {
      const own = BOSS_MODULES[id];
      const sprite = bossSprite(id);
      // BOSS_SPRITES gathers the chapter's module.
      expect(sprite).toEqual({ rows: own.ROWS, pal: own.PAL });
      expect(sprite).toEqual(BOSS_SPRITES[id]);
      // 40 x 38, so the stage places every boss alike.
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

  it("draws a boss with no drawing of its own (a later chapter) as the first chapter's boss (R11b)", () => {
    const fallback = bossSprite(UNDRAWN);
    expect(fallback).toEqual({ rows: C01.ROWS, pal: C01.PAL });
    // A name on Object.prototype is not a drawing either.
    expect(bossSprite('constructor')).toEqual(fallback);
    // It is a drawing the stage can use.
    expect(() => actorFromSprite(fallback.rows, fallback.pal)).not.toThrow();
  });

  it('draws every boss taller than the heroes, on the floor, without an ink outline', () => {
    for (const id of BOSS_IDS) {
      const { rows, pal } = bossSprite(id);
      const drawn = rows.flatMap((row, y) => (/[^.]/.test(row) ? [y] : []));
      expect(drawn.at(-1), id).toBe(37);
      expect(drawn.length, id).toBeGreaterThanOrEqual(36);
      expect(keysOf(pal, INK), id).toHaveLength(0);
      // No key without a cell: the palette says what is drawn.
      for (const key of Object.keys(pal)) expect(rows.join(''), `${id} ${key}`).toContain(key);
    }
  });

  it('keeps the face in the upper two thirds', () => {
    // A composition rule: the face and the weapon stay in the upper two thirds, where the eye goes first. (The casting plate no
    // longer covers the boss; it hangs above the head line, see the golden path.) The eyes are key `e` (ruling R5).
    for (const id of BOSS_IDS) {
      const eyes = bossSprite(id).rows.findIndex((row) => row.includes('e'));
      expect(eyes, id).toBeGreaterThanOrEqual(0);
      expect(eyes, id).toBeLessThan(25);
    }
  });

  it('marks every 혼돈문 boss with the glowing knot', () => {
    for (const id of CHAOS_IDS) {
      const { rows, pal } = bossSprite(id);
      const glow = keysOf(pal, KNOT_NEON);
      expect(glow, id).not.toHaveLength(0);
      // The light is drawn, not only listed.
      for (const key of glow) expect(rows.join(''), `${id} ${key}`).toContain(key);
    }
  });

  it("ties each 혼돈문 boss's glowing knot at its waist", () => {
    for (const id of CHAOS_IDS) {
      const { rows, pal } = bossSprite(id);
      const knots = knotsAtWaist(rows, pal, WAIST_ROWS[id]);
      expect(knots, id).not.toHaveLength(0);
      // With the knot's light cut out (cloth in its place), no knot is found, though the boss's other
      // verdigris lights are still drawn: the check guards the knot itself.
      const cloth = keysOf(pal, '#256A52')[0] ?? '.';
      const cut = rows.map((row, y) =>
        [...row].map((cell, x) => (knots.some(([kx, ky]) => kx === x && ky === y) ? cloth : cell)).join(''),
      );
      expect(knotsAtWaist(cut, pal, WAIST_ROWS[id]), `${id} without its knot`).toHaveLength(0);
    }
  });

  it("marks every 망각곡 boss with one strip of eight lights, some gone dark, and no 혼돈문 boss", () => {
    for (const id of VALLEY_IDS) {
      const { rows, pal } = bossSprite(id);
      const strips = lightStrips(rows, pal);
      expect(strips, id).toHaveLength(1);
      // Seven lights, with steel over the last one, are not a strip: the check counts the cells.
      const [x, y] = strips[0] ?? [0, 0];
      const steel = keysOf(pal, '#6C7586')[0] ?? '.';
      const short = rows.map((row, r) => (r === y ? `${row.slice(0, x + STRIP_BITS - 1)}${steel}${row.slice(x + STRIP_BITS)}` : row));
      expect(lightStrips(short, pal), `${id} with seven lights`).toHaveLength(0);
      // The lights are the ASCII bits of the chapter's last digit.
      const bits = [...(rows[y] ?? '').slice(x, x + STRIP_BITS)].map((key) => (pal[key]?.toUpperCase() === KNOT_NEON ? '1' : '0')).join('');
      expect(String.fromCharCode(Number.parseInt(bits, 2)), `${id} ${bits}`).toBe(id[2]);
    }
    for (const id of [...CHAOS_IDS, ...WORKS_IDS]) expect(lightStrips(bossSprite(id).rows, bossSprite(id).pal), id).toHaveLength(0);
  });

  it("marks every 만상공방 boss with one owner's plate at the belt, its slot empty and its lamp lit, and no other boss", () => {
    for (const id of WORKS_IDS) {
      const { rows, pal } = bossSprite(id);
      const plates = ownersPlates(rows, pal);
      expect(plates, id).toHaveLength(1);
      const [x, y] = plates[0] ?? [0, 0];
      // At the belt: under the chest, over the knees.
      expect(y, id).toBeGreaterThanOrEqual(22);
      expect(y, id).toBeLessThanOrEqual(30);
      // A name in the slot, a lamp gone out or a gap in the brass is not the sign: the check looks at every cell.
      const spoilt = (dx: number, dy: number, key: string): string[] => rows.map((row, r) => (r === y + dy ? `${row.slice(0, x + dx)}${key}${row.slice(x + dx + 1)}` : row));
      const lamp = keysOf(pal, LIME)[0] ?? '';
      const slot = keysOf(pal, SLOT)[0] ?? '';
      expect(ownersPlates(spoilt(2, 1, lamp), pal), `${id} with a mark in the slot`).toHaveLength(0);
      expect(ownersPlates(spoilt(6, 2, slot), pal), `${id} with half a lamp`).toHaveLength(0);
      expect(ownersPlates(spoilt(0, 3, '.'), pal), `${id} with a broken rim`).toHaveLength(0);
    }
    for (const id of [...CHAOS_IDS, ...VALLEY_IDS]) expect(ownersPlates(bossSprite(id).rows, bossSprite(id).pal), id).toHaveLength(0);
  });

  it("lights 만상공방's bosses in lime, sparingly, and never in verdigris; and no one else in lime", () => {
    for (const id of WORKS_IDS) {
      const { rows, pal } = bossSprite(id);
      for (const green of VERDIGRIS) expect(keysOf(pal, green), `${id} ${green}`).toHaveLength(0);
      const lime = keysOf(pal, LIME);
      const lit = [...rows.join('')].filter((key) => lime.includes(key)).length;
      expect(lit, id).toBeGreaterThan(2);
      expect(lit, id).toBeLessThanOrEqual(LIME_BUDGET);
      // The whites of the eyes are lime (direction §13.6).
      expect(pal['e']?.toUpperCase(), id).toBe(LIME);
    }
    for (const id of [...CHAOS_IDS, ...VALLEY_IDS]) expect(keysOf(bossSprite(id).pal, LIME), id).toHaveLength(0);
    for (const faction of FACTION_IDS) expect(keysOf(HEROES[faction].pal, LIME), faction).toHaveLength(0);
  });

  it('draws 잔영귀 as a line of light with no one in it', () => {
    const { rows, pal } = bossSprite('cpp02-boss' as BossId);
    const line = ['#DDE7FF', '#8798EE', '#95A6F0'].flatMap((colour) => keysOf(pal, colour));
    const old = ['#6370BC', '#4B5698'].flatMap((colour) => keysOf(pal, colour));
    expect([line.length, old.length]).toEqual([3, 2]);
    // Everything the street cannot reach from outside, going up, down and sideways, is inside the outline.
    const [w, h] = [rows[0]?.length ?? 0, rows.length];
    const outside = new Set([0]);
    for (const at of outside) {
      const [x, y] = [at % (w + 2), Math.floor(at / (w + 2))];
      for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
        if (i >= 0 && j >= 0 && i < w + 2 && j < h + 2 && (rows[j - 1]?.[i - 1] ?? '.') === '.') outside.add(j * (w + 2) + i);
      }
    }
    const within = rows.flatMap((row, y) => [...row].flatMap((key, x) => (key === '.' && !outside.has((y + 1) * (w + 2) + x + 1) ? [`${x},${y}`] : [])));
    // The street shows through him: the head and the robe are empty.
    expect(within.length).toBeGreaterThan(300);
    // Solid are only his eyes, the plate and the lantern.
    const solid = rows.flatMap((row, y) => [...row].flatMap((key, x) => (key === '.' || key === 'e' || line.includes(key) || old.includes(key) ? [] : [[x, y] as const])));
    for (const [x, y] of solid) expect((x >= 11 && x <= 18 && y >= 25 && y <= 28) || (x >= 11 && x <= 18 && y >= 32), `(${x}, ${y})`).toBe(true);
  });

  it("keeps the heroes' neons off the bosses, but for 쌍갈래 검마's seal-neon sword", () => {
    for (const id of BOSS_IDS) {
      const { pal } = bossSprite(id);
      for (const faction of FACTION_IDS) {
        for (const colour of FACTION_NEON[faction]) {
          const allowed = id === 'c05-boss' && faction === 'magyo' && colour === '#FF4A5C';
          if (!allowed) expect(keysOf(pal, colour), `${id} has ${faction}'s ${colour}`).toHaveLength(0);
        }
      }
    }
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
