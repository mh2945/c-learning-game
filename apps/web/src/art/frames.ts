import type { BossId, FactionId } from '@clg/core';
import { actorFromSprite } from '../fx/actor.ts';
import type { Drawing, Rig } from '../fx/pose.ts';
import { HERO_GRID, SCARF_TAIL } from './heroes.ts';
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

/**
 * What a fighting drawing changes: the cells it clears ([x0, y0, x1, y1], inclusive), the clothes that show where
 * an arm hung (`under`: drawn in empty cells only, beneath a cape), and what it lays over everything.
 */
interface Patch {
  cut: readonly (readonly [number, number, number, number])[];
  under?: readonly Block[];
  draw: readonly Block[];
}

/** Room round the hero's grid for a raised or outstretched weapon (the same left and right, so the feet stay). */
const SIDE = 14;
const ABOVE = 9;

interface HeroMoves {
  windup: Patch;
  strike: Patch;
}

/** The legs thrown apart in a lunge, under the hem: the three heroes wear the same boots. */
const LUNGE: Patch = {
  cut: [[13, 31, 31, 34]],
  draw: [{
    x: 9,
    y: 31,
    rows: [
      '.....KNNN........NNNN.....',
      '...KnnN............KnnN...',
      '.KnzN...............KzNnK.',
      'KKKKK...............KKKKKK',
    ],
  }],
};

const MOVES: Readonly<Record<FactionId, HeroMoves>> = {
  // The light-sword: raised high behind the head, then cut level through the enemy.
  mudang: {
    windup: {
      cut: [[27, 20, 43, 23], [30, 24, 43, 32]],
      draw: [{
        x: 21,
        y: -8,
        rows: [
          'z...........',
          '.zx.........',
          '.zxZ........',
          '..zxZ.......',
          '..zxZ.......',
          '...zxZ......',
          '....zxZ.....',
          '....zxZ.....',
          '.....zxZ....',
          '......zxZ...',
          '......zxZ...',
          '.......zxZ..',
          '.......zxZ..',
          '........zxZ.',
          '.........zxZ',
        ],
      }, {
        x: 26,
        y: 7,
        rows: [
          '...GGGG..',
          '.....nn..',
          '.....ss..',
          '....NNs..',
          '....NNn..',
          '....Rrd..',
          '...RRrd..',
          '...RRrrd.',
          '..RRRrrd.',
          '..RRRrrd.',
          '..RRrrrd.',
          '.RRRrrd..',
          '.RRRrrd..',
          'RRRrrd...',
          'RRrrdd...',
          '.rrdd....',
        ],
      }],
    },
    strike: {
      cut: [[27, 20, 43, 23], [30, 24, 43, 32]],
      draw: [{
        x: 24,
        y: 19,
        rows: [
          '.RRRRrrrr.....G................',
          'RRRRRrrrrNNssnGzzzzzzzzzzzzzz..',
          'RRRrrrrddNNssnGxxxxxxxxxxxxxxz.',
          '.rrrrddd......GZZZZZZZZZZZZZ...',
          '..dddd........G................',
        ],
      }],
    },
  },
  // The iron staff: levelled in both hands and drawn back, then thrust.
  sorim: {
    windup: {
      cut: [[30, 0, 37, 34], [27, 21, 29, 23], [14, 22, 19, 30]],
      under: [{
        x: 15,
        y: 23,
        rows: [
          '..RRR',
          '.RRRr',
          '.RRRr',
          'RRRRr',
          'RRRrr',
          'RRRrd',
          'RRrd.',
          'ddd..',
        ],
      }],
      draw: [{
        x: -3,
        y: 18,
        rows: [
          '..................................iiZZ..',
          '.................................i....Z.',
          '................................i..zy..i',
          'iiizziiiiiiiiiiiiiiiiizzzzziiizii.zxxy.Z',
          'IIIZZIIIIIIIIIIIIIIIIIIIIIIIIIZII.zxxy.Z',
          '................................I..zy..i',
          '.................................I....Z.',
          '..................................IIIZ..',
        ],
      }, {
        x: 9,
        y: 19,
        rows: [
          '....1122',
          '..112223',
          '.NNN223.',
          'Nsss33..',
          'Ntss....',
          '.tt.....',
        ],
      }, {
        x: 25,
        y: 20,
        rows: [
          '222...',
          '122NN.',
          '.23Nss',
          '..3Nst',
          '....tt',
        ],
      }],
    },
    strike: {
      cut: [[30, 0, 37, 34], [27, 21, 29, 23], [14, 22, 19, 30]],
      under: [{
        x: 15,
        y: 23,
        rows: [
          '..RRR',
          '.RRRr',
          '.RRRr',
          'RRRRr',
          'RRRrr',
          'RRRrd',
          'RRrd.',
          'ddd..',
        ],
      }],
      draw: [{
        x: 15,
        y: 18,
        rows: [
          '..................................iiZZ..',
          '.................................i....Z.',
          '................................i..zy..i',
          'iiizziiiiiiiiiiiiiiiiizzzzziiizii.zxxy.Z',
          'IIIZZIIIIIIIIIIIIIIIIIIIIIIIIIZII.zxxy.Z',
          '................................I..zy..i',
          '.................................I....Z.',
          '..................................IIIZ..',
        ],
      }, {
        x: 15,
        y: 19,
        rows: [
          '.11122...',
          '1112222..',
          '.12222NN.',
          '..2233sss',
          '......sst',
          '.......tt',
        ],
      }, {
        x: 26,
        y: 19,
        rows: [
          '2222......',
          '12222222..',
          '.122222NN.',
          '...3333sss',
          '.......sst',
          '........tt',
        ],
      }],
    },
  },
  // The machine arm: hauled back over the shoulder, the hand open, then driven through the enemy.
  magyo: {
    windup: {
      cut: [[13, 23, 18, 31]],
      under: [{
        x: 15,
        y: 23,
        rows: [
          '..RRR',
          '..RRr',
          '.RRRr',
          '.RRRr',
          'RRRrr',
          'RRRrd',
          'RRrrd',
          '2RRd.',
          '2.2..',
        ],
      }],
      draw: [{
        x: 0,
        y: 4,
        rows: [
          '.zm...mz......',
          '.mMm..mMm..mz.',
          '..mMm.mMm.mMm.',
          '..mMMmmMMmmMm.',
          '...mMMMMMMMmu.',
          '...mMMzzMMmuU.',
          '....mMzzMMmuU.',
          '....mmMMMmuuU.',
          '.....UuuuuUU..',
          '......mMMzmuU.',
          '......mMMzmuU.',
          '.......mMMzmuU',
          '.......mMMxmuU',
          '........mmmuuU',
          '.........uuuUU',
        ],
      }],
    },
    strike: {
      cut: [[13, 23, 18, 31]],
      under: [{
        x: 15,
        y: 23,
        rows: [
          '..RRR',
          '..RRr',
          '.RRRr',
          '.RRRr',
          'RRRrr',
          'RRRrd',
          'RRrrd',
          '2RRd.',
          '2.2..',
        ],
      }],
      draw: [{
        x: 14,
        y: 15,
        rows: [
          '........................mmz.',
          '......................mMMmu.',
          '.....................mMMmu..',
          '....................mMMmu...',
          '.mMMMm.............mMMMmu...',
          'mMMMMmuummmmuMMMMMMMMMMMmmmm',
          'MMzzMmuummmmuMzzzzxMMzzMMMMz',
          'mmmMmmuuuuuuUmmmmmmmMMMMuuuu',
          '.uuuuUUUUUUUUuuuuuuumMMmu...',
          '..UUU................mMMmu..',
          '......................mMMmu.',
          '........................mmz.',
        ],
      }],
    },
  },
};

/** `rows` on a grid with `SIDE` empty columns each side and `ABOVE` empty rows on top. */
function widened(rows: readonly string[]): string[][] {
  const w = (rows[0]?.length ?? 0) + SIDE * 2;
  const side = '.'.repeat(SIDE);
  return [...Array.from({ length: ABOVE }, () => [...'.'.repeat(w)]), ...rows.map((row) => [...side, ...row, ...side])];
}

/** Lays a block's cells over the grid. A cell off the grid is a mistake in the drawing, so it throws. */
function lay(grid: string[][], { x, y, rows }: Block): void {
  rows.forEach((row, j) => {
    [...row].forEach((cell, i) => {
      if (cell === '.') return;
      const line = grid[y + j + ABOVE];
      if (line?.[x + i + SIDE] === undefined) throw new RangeError(`a cell at (${x + i}, ${y + j}) is off the grid`);
      line[x + i + SIDE] = cell;
    });
  });
}

/** `rows` with only the cells that are empty in `grid`. */
function behind(grid: readonly (readonly string[])[], { x, y, rows }: Block): Block {
  const empty = (i: number, j: number): boolean => ' .'.includes(grid[y + j + ABOVE]?.[x + i + SIDE] ?? 'x');
  return { x, y, rows: rows.map((row, j) => [...row].map((cell, i) => (empty(i, j) ? cell : '.')).join('')) };
}

/**
 * The hero's rows with `patches` on: every cut first, then the clothes under an arm, then what the hero wears
 * (a space in `worn` is a cell it hides), then the new cells. `rigid` marks the new cells, so a staff that
 * crosses the scarf does not wave with it.
 */
function patched(rows: readonly string[], worn: readonly string[], patches: readonly Patch[]): { rows: string[]; rigid: Uint8Array } {
  const grid = widened(rows);
  for (const { cut } of patches) {
    for (const [x0, y0, x1, y1] of cut) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lay(grid, { x, y, rows: [' '] });
    }
  }
  for (const { under = [] } of patches) for (const block of under) lay(grid, behind(grid, block));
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

/** Each faction's neon, and the bosses' verdigris and the seal neon of 쌍갈래 검마's near sword (direction §11.1). */
const HERO_NEON: Readonly<Record<FactionId, readonly string[]>> = { mudang: ['#6FC3FF'], sorim: ['#FFB938'], magyo: ['#FF4A5C'] };
const BOSS_NEON: readonly string[] = ['#41E0A8', '#FF4A5C'];

const HERO_RIG = { w: HERO_GRID.w, h: HERO_GRID.h, facing: 1, waist: HERO_GRID.waist } as const;
/** What flies back at the near shoulder: the scarf's tail, or with the cape on (it hides the tail) the whole cape. */
const SCARF = { top: SCARF_TAIL.top, bottom: SCARF_TAIL.bottom, root: 14, dir: -1 } as const;
const CAPE = { top: 18, bottom: 32, root: 14, dir: -1 } as const;
/** The eyes every hero shares: a blink closes them to skin under the lash. */
const EYES = {
  cells: [
    [19, 13], [20, 13], [24, 13], [25, 13],
    [19, 14], [20, 14], [24, 14], [25, 14],
    [20, 15], [24, 15],
  ],
} as const;

const HERO_RIGS: Readonly<Record<FactionId, Rig>> = {
  mudang: { ...HERO_RIG, cloth: [{ top: 3, bottom: 14, root: 15, dir: -1 }, SCARF], eyes: { ...EYES, lid: '#FAE8DE' } },
  sorim: { ...HERO_RIG, cloth: [SCARF], eyes: { ...EYES, lid: '#F6DDC8' } },
  magyo: { ...HERO_RIG, cloth: [{ top: 5, bottom: 15, root: 16, dir: -1 }, SCARF], eyes: { ...EYES, lid: '#F6E2D8' } },
};

/** The hero as a fighter, dressed as the save dresses them (`heroSprite`). */
export function heroFigure(faction: FactionId | null, cosmetics: readonly string[]): Figure {
  const who = faction ?? 'mudang';
  const plain = heroSprite(who, []).rows;
  const { rows, pal } = heroSprite(who, cosmetics);
  const worn = rows.map((row, y) => [...row].map((cell, x) => (cell === plain[y]?.[x] ? '.' : cell === '.' ? ' ' : cell)).join(''));
  const moves = MOVES[who];
  const rig = HERO_RIGS[who];
  const frame = (...patches: Patch[]): Drawing => {
    const drawn = patched(plain, worn, patches);
    return { ...actorFromSprite(drawn.rows, pal), rigid: drawn.rigid };
  };
  return {
    frames: { stand: frame(), windup: frame(moves.windup), dash: frame(LUNGE, moves.windup), strike: frame(LUNGE, moves.strike) },
    rig: cosmetics.includes('cape-red') ? { ...rig, cloth: rig.cloth.map((c) => (c === SCARF ? CAPE : c)) } : rig,
    neon: HERO_NEON[who],
  };
}

const BOSS_RIG = { w: 40, h: 38, facing: -1 } as const;
const C01_RIG: Rig = {
  ...BOSS_RIG,
  waist: 27,
  arm: { top: 17, bottom: 28, joint: 7 },
  cloth: [{ top: 3, bottom: 13, root: 24, dir: 1 }],
};

const BOSS_RIGS: Readonly<Record<BossId, Rig>> = {
  'c01-boss': C01_RIG,
  // The empty sleeve, with the phantom hand and the shards before it.
  'c02-boss': { ...BOSS_RIG, waist: 27, arm: { top: 0, bottom: 27, joint: 9 }, cloth: [{ top: 13, bottom: 17, root: 27, dir: 1 }] },
  // The abacus, the fist and the forearm that hold it.
  'c03-boss': { ...BOSS_RIG, waist: 28, arm: { top: 3, bottom: 17, joint: 13 }, cloth: [{ top: 8, bottom: 11, root: 27, dir: 1 }] },
  // The capsule and the falling drop.
  'c04-boss': { ...BOSS_RIG, waist: 28, arm: { top: 23, bottom: 35, joint: 7 }, cloth: [{ top: 16, bottom: 20, root: 27, dir: 1 }] },
  // The near sword.
  'c05-boss': { ...BOSS_RIG, waist: 29, arm: { top: 0, bottom: 19, joint: 9 }, cloth: [{ top: 1, bottom: 11, root: 25, dir: 1 }] },
  // His hands are hidden: only the cape's edge stirs.
  'c06-boss': { ...BOSS_RIG, waist: 28, cloth: [{ top: 20, bottom: 36, root: 33, dir: 1 }] },
  // The sleeve, the hand and the spare mask in it; behind, the long hair and the far sleeve.
  'c07-boss': { ...BOSS_RIG, waist: 28, arm: { top: 9, bottom: 29, joint: 8 }, cloth: [{ top: 8, bottom: 18, root: 24, dir: 1 }, { top: 19, bottom: 30, root: 28, dir: 1 }] },
  // The bare arm, reaching; the mane behind. The legs fold at the springs, so a crouch presses them flat.
  'c08-boss': { ...BOSS_RIG, waist: 27, arm: { top: 14, bottom: 19, joint: 8 }, cloth: [{ top: 1, bottom: 12, root: 25, dir: 1 }] },
  // The forearm and its open hand. Nothing waves: a wave would tear the double's lines of light.
  'c09-boss': { ...BOSS_RIG, waist: 28, arm: { top: 22, bottom: 24, joint: 5 }, cloth: [] },
  // The open hand and the wrist that shows the way; the cloak's torn side behind.
  'c10-boss': { ...BOSS_RIG, waist: 29, arm: { top: 13, bottom: 19, joint: 6 }, cloth: [{ top: 16, bottom: 36, root: 29, dir: 1 }] },
  // The arm and its flat hand. The glide bends at the legs, over the wheels; the beard and the coat's tail fly behind.
  'c11-boss': { ...BOSS_RIG, waist: 25, arm: { top: 14, bottom: 17, joint: 7 }, cloth: [{ top: 11, bottom: 23, root: 25, dir: 1 }] },
  // The open hand under the song; behind, the mouth of the raised sleeve and the coat's tail.
  'c12-boss': { ...BOSS_RIG, waist: 28, arm: { top: 20, bottom: 25, joint: 8 }, cloth: [{ top: 12, bottom: 18, root: 33, dir: 1 }, { top: 28, bottom: 34, root: 28, dir: 1 }] },
  // The hand, its bowl and the water that falls through it. Nothing waves: he is all weight and steel.
  'c13-boss': { ...BOSS_RIG, waist: 28, arm: { top: 22, bottom: 28, joint: 8 }, cloth: [] },
  // The hand that pulls you in. Nothing waves: he is all stiff mirrors.
  'c14-boss': { ...BOSS_RIG, waist: 30, arm: { top: 14, bottom: 20, joint: 6 }, cloth: [] },
  // The needle fingers and the wrist. Nothing waves: he is stitched tight.
  'c15-boss': { ...BOSS_RIG, waist: 28, arm: { top: 5, bottom: 26, joint: 9 }, cloth: [] },
  // The living half's sleeve and hand.
  'c16-boss': { ...BOSS_RIG, waist: 27, arm: { top: 16, bottom: 28, joint: 6 }, cloth: [] },
  // The hand held out, palm up. The load is stiff; the rags' tail flies under it.
  'c17-boss': { ...BOSS_RIG, waist: 30, arm: { top: 24, bottom: 28, joint: 6 }, cloth: [{ top: 30, bottom: 35, root: 19, dir: 1 }] },
  // The whole puppet, its back heel at the joint: the master only points, the puppet goes out with the blow. The robe's far side waves.
  'c18-boss': { ...BOSS_RIG, waist: 28, arm: { top: 18, bottom: 37, joint: 13 }, cloth: [{ top: 19, bottom: 36, root: 31, dir: 1 }] },
  // The staff, the hand on it and the sleeve; the robe's tail behind. The lanterns hang too high to wave: a wave would bend them.
  'c19-boss': { ...BOSS_RIG, waist: 29, arm: { top: 2, bottom: 37, joint: 3 }, cloth: [{ top: 27, bottom: 36, root: 17, dir: 1 }] },
  // The brush hand and its steel wrist; the stroke stays where it was painted. The hem stirs behind.
  'c20-boss': { ...BOSS_RIG, waist: 29, arm: { top: 15, bottom: 30, joint: 13 }, cloth: [{ top: 28, bottom: 36, root: 31, dir: 1 }] },
  // The hand and the page in it. The floating pages are too high to wave: a wave would bend them.
  'c21-boss': { ...BOSS_RIG, waist: 28, arm: { top: 18, bottom: 24, joint: 8 }, cloth: [{ top: 28, bottom: 36, root: 20, dir: 1 }] },
  // The raised sleeve, and the letters that go out before it. The far sleeve and the train of the robe wave.
  'c22-boss': { ...BOSS_RIG, waist: 29, arm: { top: 3, bottom: 27, joint: 14 }, cloth: [{ top: 16, bottom: 36, root: 30, dir: 1 }] },
};

/** The boss as a fighter: its one drawing, bent by its rig (a boss not drawn yet uses 무성객's, like its sprite). */
export function bossFigure(id: BossId): Figure {
  const { rows, pal } = bossSprite(id);
  const actor = actorFromSprite(rows, pal);
  const rig = (Object.hasOwn(BOSS_RIGS, id) ? BOSS_RIGS[id] : undefined) ?? C01_RIG;
  return { frames: { stand: actor, windup: actor, dash: actor, strike: actor }, rig, neon: BOSS_NEON };
}
