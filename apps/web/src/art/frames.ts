import type { BossId, FactionId } from '@clg/core';
import { actorFromSprite } from '../fx/actor.ts';
import type { Drawing, Rig } from '../fx/pose.ts';
import { bossSprite, heroSprite } from './sprites.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' leaves the cell under it, any other character is a key of the hero's palette.

/** The drawings a fighter fights in: standing, the weapon drawn back, rushing in with it, and the blow. */
export type FrameName = 'stand' | 'windup' | 'dash' | 'strike';

/** A fighter the stage can move: its drawings and where they bend. */
export interface Figure {
  frames: Readonly<Record<FrameName, Drawing>>;
  rig: Rig;
  /** The neons it is drawn with: their cells glow. */
  neon: readonly string[];
}

/** A block of cells laid over the hero, its top-left at (x, y) in the hero's own columns and rows. */
interface Block {
  x: number;
  y: number;
  rows: readonly string[];
}

/** What a fighting drawing changes: the cells it clears ([x0, y0, x1, y1], inclusive) and what it lays over. */
interface Patch {
  cut: readonly (readonly [number, number, number, number])[];
  draw: readonly Block[];
}

/** Room round the hero's 24 x 38 for a raised or outstretched weapon (the same left and right, so the feet stay). */
const SIDE = 22;
const ABOVE = 10;

/** The legs thrown apart in a lunge, under the robe's hem on row 30; `n` and `N` are the trousers' keys. */
const lunge = (lit: string, plain: string): Patch => ({
  cut: [[0, 31, 18, 37]],
  draw: [
    {
      x: 0,
      y: 30,
      rows: [
        '.....kkkkkkkkkkkkk.......',
        '....kLnnnnkkknnnnnkk.....',
        '...kLnnnkk...kkLnnnnk....',
        '..kLnnnk.......kkLnnnk...',
        '..kLnnk..........kLnnk...',
        '.kffffk..........kffffkk.',
        '.kFFFFk..........kFFFFFFk',
        '..kkkk............kkkkkk.',
      ].map((row) => row.replaceAll('L', lit).replaceAll('n', plain)),
    },
  ],
});

interface HeroMoves {
  legs: Patch;
  windup: Patch;
  strike: Patch;
}

/** 소림's staff held level in both hands, the head of light toward the enemy; `x` is its butt. */
const levelStaff = (x: number): Patch => ({
  cut: [
    [17, 0, 23, 2],
    [17, 3, 23, 3],
    [18, 4, 23, 5],
    [19, 6, 23, 37],
    [17, 21, 18, 22],
    [4, 23, 7, 27],
  ],
  draw: [
    {
      x,
      y: 17,
      rows: [
        '....................................kkk..',
        '...................................kOOLk.',
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkOLoLLk',
        'kollllllllllllllllllllllllyyyyyyyykOoxoLk',
        'kOLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLkLLoZZk',
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.kLLZk.',
        '....................................kkk..',
      ],
    },
  ],
});

const MOVES: Readonly<Record<FactionId, HeroMoves>> = {
  // The light-sword: raised over the shoulder, then cut level through the enemy.
  mudang: {
    legs: lunge('n', 'n'),
    windup: {
      cut: [[16, 19, 23, 30]],
      draw: [
        {
          x: 13,
          y: -8,
          rows: [
            '.xk.......',
            '.oOk......',
            '.ooOk.....',
            '..ooOk....',
            '..ooOk....',
            '...ooOk...',
            '...ooOk...',
            '....ooOk..',
            '....ooOk..',
            '.....ooOk.',
            '.....ooOk.',
            '......oOk.',
            '.....kgggk',
            '......kssk',
            '......kSSk',
            '.....kDTDk',
            '.....kwtwk',
            '....kWwwvk',
            '....kWwwvk',
            '...kWWwwvk',
            '...kWWwvvk',
            '...kWWwvk.',
            '...kWwwvk.',
            '..kWWwvk..',
            '..WWwwvk..',
            '..Wwwvk...',
            '..wwvk....',
            '..wvk.....',
            '..kk......',
          ],
        },
      ],
    },
    strike: {
      cut: [[16, 19, 23, 30]],
      draw: [
        {
          x: 14,
          y: 16,
          rows: [
            '.kkkkkkkkk....................',
            'wwWWWWWWWtk.k.................',
            'wwwWWWWwwTDkgkkkkkkkkkkkkkkk..',
            'wwwwwwwvvTDssgooooooooooooooxk',
            'vvwwwvvvvkDSSgOOOOOOOOOOOOOk..',
            'kkvvvvkkk.kkkgkkkkkkkkkkkkk...',
            '..kkkk......k.................',
          ],
        },
      ],
    },
  },
  // The iron staff: levelled and drawn back, then thrust with both hands.
  sorim: {
    legs: lunge('N', 'n'),
    windup: {
      ...levelStaff(-14),
      draw: [...levelStaff(-14).draw, { x: 5, y: 19, rows: ['kTDk', 'kDDk', 'kDDk', '.kk.'] }, { x: 14, y: 17, rows: ['uuVk', 'uuVk', 'kssk', 'ksSk', 'kSSk', '.kk.'] }],
    },
    strike: {
      ...levelStaff(4),
      draw: [...levelStaff(4).draw, { x: 7, y: 19, rows: ['kTDk', 'kDDk', 'kDDk', '.kk.'] }, { x: 14, y: 16, rows: ['.kkkkk...', 'uuuuuukk.', 'uuuuuVVk.', 'kkVVkssk.', '..kkksSk.', '....kSSk.', '.....kk..'] }],
    },
  },
  // The machine arm: hauled back over the shoulder, claw open, then raked through the enemy.
  magyo: {
    legs: lunge('l', 'd'),
    windup: {
      cut: [
        [4, 20, 7, 27],
        [3, 28, 8, 29],
        [4, 30, 7, 30],
      ],
      draw: [
        {
          x: -8,
          y: 3,
          rows: [
            '..kk..kk.....',
            '.kotkkotk.kk.',
            '.kTk.kTk.kotk',
            'kTDk.kTDkkTk.',
            'kTTDkTTkkTDk.',
            '.kTTTTTTTTk..',
            '.kTtTTOTDDk..',
            '..kTTToTDk...',
            '...kttxoTk...',
            '....kttoTDk..',
            '.....ktToTDk.',
            '......kttoTDk',
            '.......kttTDk',
            '........kttDk',
          ],
        },
      ],
    },
    strike: {
      cut: [
        [4, 20, 7, 27],
        [3, 28, 8, 29],
        [4, 30, 7, 30],
      ],
      draw: [
        {
          x: 5,
          y: 13,
          rows: [
            '.....................kkk...',
            '....................kttTk..',
            '...................kotkkTk.',
            '..kkkkkkkkkkkkkkkkkkTTk.kk.',
            '.kttttttktttttttkTtTTkkkkk.',
            'ktTTTTTTkTTTTTTTkTTTTottTTk',
            'kToooxooooooooooookTTTkkkkk',
            'kTTTTTTTkTTTTTTTkTTTTkk....',
            '.kDDDDDDkDDDDDDDkDTTottTk..',
            '..kkkkkkkkkkkkkkkkkkDkkkTk.',
            '....................kTTk.kk',
            '.....................kkTk..',
            '.......................kk..',
          ],
        },
      ],
    },
  },
};

/** `rows` on a grid with `SIDE` empty columns each side and `ABOVE` empty rows on top. */
function widened(rows: readonly string[]): string[][] {
  const w = (rows[0]?.length ?? 0) + SIDE * 2;
  const side = '.'.repeat(SIDE);
  return [...Array.from({ length: ABOVE }, () => [...'.'.repeat(w)]), ...rows.map((row) => [...side, ...row, ...side])];
}

function lay(grid: string[][], { x, y, rows }: Block): void {
  rows.forEach((row, j) => {
    [...row].forEach((cell, i) => {
      const line = grid[y + j + ABOVE];
      if (cell !== '.' && line !== undefined && line[x + i + SIDE] !== undefined) line[x + i + SIDE] = cell;
    });
  });
}

/**
 * The hero's rows with `patches` on: every cut first, then what the hero wears, then the new cells. `rigid`
 * marks the new cells, so a staff that crosses the scarf does not wave with it.
 */
function patched(rows: readonly string[], worn: readonly string[], patches: readonly Patch[]): { rows: string[]; rigid: Uint8Array } {
  const grid = widened(rows);
  for (const { cut } of patches) {
    for (const [x0, y0, x1, y1] of cut) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lay(grid, { x, y, rows: [' '] });
    }
  }
  lay(grid, { x: 0, y: 0, rows: worn });
  const fresh = grid.map((row) => row.map(() => '.'));
  for (const { draw } of patches) {
    for (const block of draw) {
      lay(grid, block);
      lay(fresh, block);
    }
  }
  return {
    rows: grid.map((row) => row.join('').replaceAll(' ', '.')),
    rigid: Uint8Array.from(fresh.flat(), (cell) => (cell === '.' ? 0 : 1)),
  };
}

/** Each faction's neon, and 혼돈문's verdigris and the seal neon of 쌍갈래 검마's near sword (direction §11.1). */
const HERO_NEON: Readonly<Record<FactionId, readonly string[]>> = { mudang: ['#6FC3FF'], sorim: ['#FFB938'], magyo: ['#FF4A5C'] };
const BOSS_NEON: readonly string[] = ['#41E0A8', '#FF4A5C'];

const HERO_RIG = { w: 24, h: 38, facing: 1, waist: 25 } as const;
/** What flies back at the near shoulder: the scarf's tail, or with the cape on (it hides the tail) the whole cape. */
const SCARF = { top: 16, bottom: 23, root: 4, dir: -1 } as const;
const CAPE = { top: 16, bottom: 36, root: 4, dir: -1 } as const;

const HERO_RIGS: Readonly<Record<FactionId, Rig>> = {
  mudang: {
    ...HERO_RIG,
    cloth: [
      { top: 1, bottom: 7, root: 5, dir: -1 },
      SCARF,
    ],
    eyes: { cells: [[16, 10]], lid: '#F2CBA0' },
  },
  sorim: {
    ...HERO_RIG,
    cloth: [SCARF],
    eyes: {
      cells: [
        [13, 10],
        [16, 10],
      ],
      lid: '#F2CBA0',
    },
  },
  magyo: {
    ...HERO_RIG,
    cloth: [
      { top: 1, bottom: 8, root: 5, dir: -1 },
      SCARF,
    ],
    eyes: {
      cells: [
        [13, 11],
        [16, 11],
      ],
      lid: '#1F2430',
    },
  },
};

/** The hero as a fighter, dressed as the save dresses them (`heroSprite`). */
export function heroFigure(faction: FactionId | null, cosmetics: readonly string[]): Figure {
  const who = faction ?? 'mudang';
  const plain = heroSprite(who, []).rows;
  const { rows, pal } = heroSprite(who, cosmetics);
  const worn = rows.map((row, y) => [...row].map((cell, x) => (cell === plain[y]?.[x] ? '.' : cell)).join(''));
  const moves = MOVES[who];
  const rig = HERO_RIGS[who];
  const frame = (...patches: Patch[]): Drawing => {
    const drawn = patched(plain, worn, patches);
    return { ...actorFromSprite(drawn.rows, pal), rigid: drawn.rigid };
  };
  return {
    frames: { stand: frame(), windup: frame(moves.windup), dash: frame(moves.legs, moves.windup), strike: frame(moves.legs, moves.strike) },
    rig: cosmetics.includes('cape-red') ? { ...rig, cloth: rig.cloth.map((c) => (c === SCARF ? CAPE : c)) } : rig,
    neon: HERO_NEON[who],
  };
}

const BOSS_RIG = { w: 40, h: 38, facing: -1 } as const;
const C01_RIG: Rig = {
  ...BOSS_RIG,
  waist: 29,
  arm: { top: 15, bottom: 26, joint: 8 },
  cloth: [{ top: 7, bottom: 12, root: 25, dir: 1 }],
};

const BOSS_RIGS: Readonly<Record<BossId, Rig>> = {
  'c01-boss': C01_RIG,
  'c02-boss': { ...BOSS_RIG, waist: 28, arm: { top: 0, bottom: 24, joint: 11 }, cloth: [{ top: 6, bottom: 14, root: 27, dir: 1 }] },
  'c03-boss': { ...BOSS_RIG, waist: 29, arm: { top: 4, bottom: 18, joint: 16 }, cloth: [{ top: 7, bottom: 11, root: 28, dir: 1 }] },
  'c04-boss': { ...BOSS_RIG, waist: 27, arm: { top: 14, bottom: 24, joint: 11 }, cloth: [{ top: 14, bottom: 19, root: 29, dir: 1 }] },
  'c05-boss': { ...BOSS_RIG, waist: 30, arm: { top: 1, bottom: 16, joint: 13 }, cloth: [{ top: 4, bottom: 13, root: 25, dir: 1 }] },
  'c06-boss': { ...BOSS_RIG, waist: 28, cloth: [] },
};

/** The boss as a fighter: its one drawing, bent by its rig (a boss not drawn yet uses 무성객's, like its sprite). */
export function bossFigure(id: BossId): Figure {
  const { rows, pal } = bossSprite(id);
  const actor = actorFromSprite(rows, pal);
  const rig = (Object.hasOwn(BOSS_RIGS, id) ? BOSS_RIGS[id] : undefined) ?? C01_RIG;
  return { frames: { stand: actor, windup: actor, dash: actor, strike: actor }, rig, neon: BOSS_NEON };
}
