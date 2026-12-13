import type { BossId, FactionId } from '@clg/core';
import { actorFromSprite } from '../fx/actor.ts';
import type { Drawing, Rig } from '../fx/pose.ts';
import { BLOW as C01_BLOW } from './bosses/c01.ts';
import { BLOW as C02_BLOW } from './bosses/c02.ts';
import { BLOW as C03_BLOW } from './bosses/c03.ts';
import { BLOW as C04_BLOW } from './bosses/c04.ts';
import { BLOW as C05_BLOW } from './bosses/c05.ts';
import { BLOW as C06_BLOW } from './bosses/c06.ts';
import { BLOW as C07_BLOW } from './bosses/c07.ts';
import { BLOW as C08_BLOW } from './bosses/c08.ts';
import { BLOW as C09_BLOW } from './bosses/c09.ts';
import { BLOW as C10_BLOW } from './bosses/c10.ts';
import { BLOW as C11_BLOW } from './bosses/c11.ts';
import { BLOW as C12_BLOW } from './bosses/c12.ts';
import { BLOW as C13_BLOW } from './bosses/c13.ts';
import { BLOW as C14_BLOW } from './bosses/c14.ts';
import { BLOW as C15_BLOW } from './bosses/c15.ts';
import { BLOW as C16_BLOW } from './bosses/c16.ts';
import { BLOW as CPP01_BLOW } from './bosses/cpp01.ts';
import { BLOW as CPP02_BLOW } from './bosses/cpp02.ts';
import { BLOW as CPP03_BLOW } from './bosses/cpp03.ts';
import { BLOW as CPP04_BLOW } from './bosses/cpp04.ts';
import { BLOW as CPP05_BLOW } from './bosses/cpp05.ts';
import { BLOW as CPP06_BLOW } from './bosses/cpp06.ts';
import { HERO_GRID, SCARF_TAIL } from './heroes.ts';
import { patched, type Blow, type Patch } from './patch.ts';
import { bossSprite, heroSprite } from './sprites.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' leaves the cell under it, any other character is a key of the hero's palette.

/** The drawings a fighter fights in: standing, the weapon drawn back, rushing in with it, the blow, and beaten. */
export type FrameName = 'stand' | 'windup' | 'dash' | 'swing' | 'strike' | 'kneel';

/** A fighter the stage can move: its drawings and where they bend. */
export interface Figure {
  frames: Readonly<Record<FrameName, Drawing>>;
  rig: Rig;
  /** The neons it is drawn with: their cells glow. */
  neon: readonly string[];
}

interface HeroMoves {
  windup: Patch;
  /** Between the two, for a weapon that swings; a thrust goes straight to its blow. */
  swing?: Patch;
  strike: Patch;
  /** On the knees in defeat, for a weapon too long to hang there; the others kneel as they stand. */
  kneel?: Patch;
}

/** The legs thrown apart in a lunge, under the hem: the three heroes wear the same boots. */
const LUNGE: Patch = {
  legs: true,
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
  // The light-sword: raised high behind the head, swung over, then cut down through the enemy.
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
    swing: {
      cut: [[27, 20, 43, 23], [30, 24, 43, 32]],
      draw: [{
        x: 36,
        y: -4,
        rows: [
          '............z',
          '...........zx',
          '..........zxZ',
          '.........zxZ.',
          '.........zxZ.',
          '........zxZ..',
          '.......zxZ...',
          '......zxZ....',
          '.....zxZ.....',
          '.....zxZ.....',
          '....zxZ......',
          'GG.zxZ.......',
          '.GzxZ........',
          '..GG.........',
          '...G.........',
        ],
      }, {
        x: 24,
        y: 9,
        rows: [
          '............ss',
          '...........Nss',
          '..........NNN.',
          '.......RRrrNn.',
          '......RRRrrrd.',
          '.....RRRrrrrd.',
          '....RRRRrrrdd.',
          '...RRRRrrrrd..',
          '..RRRRrrrrdd..',
          '..RRRRrrrdd...',
          '.RRRRrrrrd....',
          'RRRRrrrrdd....',
          'RRRrrrrdd.....',
          '.rrrrddd......',
          '..dddd........',
        ],
      }],
    },
    strike: {
      cut: [[27, 20, 43, 23], [30, 24, 43, 32]],
      draw: [{
        x: 40,
        y: 22,
        rows: [
          'z..............',
          'xzz............',
          'Zxxzz..........',
          '.ZZxxzz........',
          '...ZZxxzz......',
          '.....ZZxxzz....',
          '.......ZZxxzz..',
          '.........ZZxxz.',
          '...........ZZxz',
        ],
      }, {
        x: 24,
        y: 18,
        rows: [
          '..RRRr...........',
          '.RRRRrrr.........',
          'RRRRRrrrrr......G',
          'RRRRrrrrrrrN....G',
          '.RRrrrrrrrdNNssG.',
          '..rrrrrrdddnNssG.',
          '...rrrdddd....G..',
          '....dddd......G..',
        ],
      }],
    },
    // Leaning on the sword: it stands in the ground, as much of it as still shows.
    kneel: {
      cut: [[27, 20, 43, 23], [30, 24, 43, 32]],
      draw: [{
        x: 25,
        y: 16,
        rows: [
          '.........n..',
          '....RRr.Nss.',
          '..RRRrrrNsst',
          '.RRRRrrrNsst',
          'RRRRrrrd.n..',
          '.RRrrrdGGGGG',
          '..rrddd.zxZ.',
          '........zxZ.',
          '........zxZ.',
          '........zxZ.',
          '........zxZ.',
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

/**
 * Each faction's neon, and the bosses': their verdigris, the seal neon of 쌍갈래 검마's near sword (direction §11.1), and
 * the lime of 만상공방, the inner stroke of 잔영귀's outline and the one core of 공심쌍마 (§13.6).
 */
const HERO_NEON: Readonly<Record<FactionId, readonly string[]>> = { mudang: ['#6FC3FF'], sorim: ['#FFB938'], magyo: ['#FF4A5C'] };
const BOSS_NEON: readonly string[] = ['#41E0A8', '#FF4A5C', '#C6F24E', '#8798EE', '#FF5CC8'];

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
  // The far hand and the light-sword hang across the waist.
  mudang: { ...HERO_RIG, held: [[[31, 22, 43, 32]]], cloth: [{ top: 3, bottom: 14, root: 15, dir: -1 }, SCARF], eyes: { ...EYES, lid: '#FAE8DE' } },
  // The ring at the staff's head.
  sorim: { ...HERO_RIG, held: [[[29, 0, 37, 7]]], cloth: [SCARF], eyes: { ...EYES, lid: '#F6DDC8' } },
  magyo: { ...HERO_RIG, cloth: [{ top: 5, bottom: 15, root: 16, dir: -1 }, SCARF], eyes: { ...EYES, lid: '#F6E2D8' } },
};

/** A fighter's rows with `patches` on, ready to pose. */
function drawing(rows: readonly string[], worn: readonly string[], patches: readonly Patch[], pal: Readonly<Record<string, string>>): Drawing {
  const drawn = patched(rows, worn, patches);
  return { ...actorFromSprite(drawn.rows, pal), rigid: drawn.rigid, under: actorFromSprite(drawn.under, pal).pixels };
}

/** The hero as a fighter, dressed as the save dresses them (`heroSprite`). */
export function heroFigure(faction: FactionId | null, cosmetics: readonly string[]): Figure {
  const who = faction ?? 'mudang';
  const plain = heroSprite(who, []).rows;
  const { rows, pal } = heroSprite(who, cosmetics);
  const worn = rows.map((row, y) => [...row].map((cell, x) => (cell === plain[y]?.[x] ? '.' : cell === '.' ? ' ' : cell)).join(''));
  const moves = MOVES[who];
  const rig = HERO_RIGS[who];
  const frame = (...patches: Patch[]): Drawing => drawing(plain, worn, patches, pal);
  return {
    frames: { stand: frame(), windup: frame(moves.windup), dash: frame(LUNGE, moves.windup), swing: frame(LUNGE, moves.swing ?? moves.strike), strike: frame(LUNGE, moves.strike), kneel: frame(...(moves.kneel === undefined ? [] : [moves.kneel])) },
    rig: cosmetics.includes('cape-red') ? { ...rig, cloth: rig.cloth.map((c) => (c === SCARF ? CAPE : c)) } : rig,
    neon: HERO_NEON[who],
  };
}

const BOSS_RIG = { w: 40, h: 38, facing: -1 } as const;
const C01_RIG: Rig = {
  ...BOSS_RIG,
  waist: 26,
  stride: true,
  arm: { top: 17, bottom: 28, joint: 7 },
  cloth: [{ top: 3, bottom: 13, root: 24, dir: 1 }],
  // The short blade, from the fist down.
  held: [[[1, 21, 4, 28]]],
};

const BOSS_RIGS: Readonly<Record<BossId, Rig>> = {
  'c01-boss': C01_RIG,
  // The empty sleeve, with the phantom hand and the shards before it.
  'c02-boss': { ...BOSS_RIG, waist: 27, arm: { top: 0, bottom: 27, joint: 9 }, cloth: [{ top: 13, bottom: 17, root: 27, dir: 1 }] },
  // The abacus, the fist and the forearm that hold it.
  'c03-boss': { ...BOSS_RIG, waist: 28, arm: { top: 3, bottom: 17, joint: 13 }, cloth: [{ top: 8, bottom: 11, root: 27, dir: 1 }] },
  // The capsule and the falling drop.
  'c04-boss': { ...BOSS_RIG, waist: 28, arm: { top: 23, bottom: 35, joint: 7 }, cloth: [{ top: 16, bottom: 20, root: 27, dir: 1 }] },
  // The arm is the near sword's. Held: that sword, and the far one, which hangs across the waist.
  'c05-boss': { ...BOSS_RIG, held: [[[0, 0, 8, 14]], [[28, 20, 39, 26], [32, 27, 39, 33]]], waist: 29, stride: true, arm: { top: 0, bottom: 19, joint: 9 }, cloth: [{ top: 1, bottom: 11, root: 25, dir: 1 }] },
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
  // The needle fingers and the wrist, held: a needle one cell wide would break where its rows lean apart. Nothing
  // waves: he is stitched tight.
  'c15-boss': { ...BOSS_RIG, held: [[[0, 5, 9, 26]]], waist: 28, arm: { top: 5, bottom: 26, joint: 9 }, cloth: [] },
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
  // The open hand, held as a hero holds a weapon. The owner's plate is held: it keeps its shape however the body bends, and
  // hangs over the legs as they fold. The tied hair and the scarf fly behind.
  'cpp01-boss': { ...BOSS_RIG, waist: 29, stride: true, arm: { top: 15, bottom: 26, joint: 7 }, cloth: [{ top: 0, bottom: 5, root: 23, dir: 1 }, { top: 11, bottom: 22, root: 30, dir: 1 }], held: [[[12, 28, 19, 31]]] },
  // The calling hand. The owner's plate is held, as on every boss of 만상공방. Nothing waves: a wave would break the lines.
  'cpp02-boss': { ...BOSS_RIG, waist: 29, stride: true, arm: { top: 13, bottom: 25, joint: 6 }, cloth: [], held: [[[11, 25, 18, 28]]] },
  // The open shutters. Held: the owner's plate; the hand that hangs past the waist; and the house in one piece, with its
  // shutters and the board under its floor.
  // Nothing waves: he is all weight.
  'cpp03-boss': { ...BOSS_RIG, waist: 30, stride: true, arm: { top: 0, bottom: 12, joint: 12 }, cloth: [], held: [[[13, 26, 20, 29]], [[3, 28, 7, 32], [8, 28, 8, 31]], [[0, 0, 39, 12], [16, 13, 39, 21], [30, 22, 38, 27]]] },
  // The hand of tools. Held: the owner's plate; and the case with its open door, so that the door never bends on its hinges.
  // Nothing waves: he is an old man at his bench.
  'cpp04-boss': { ...BOSS_RIG, waist: 30, arm: { top: 9, bottom: 23, joint: 8 }, cloth: [], held: [[[12, 28, 19, 31]], [[11, 13, 27, 26], [28, 11, 38, 26]]] },
  // The finished arm. The bare one belongs to the body: a frame does not bend. Held: the owner's plate.
  'cpp05-boss': { ...BOSS_RIG, waist: 30, stride: true, arm: { top: 14, bottom: 23, joint: 8 }, cloth: [], held: [[[13, 26, 20, 29]]] },
  // The first one's near hand. Held: the core with the hands on it and the owner's plate under it, in one piece between the
  // two. The legs fold from the trousers down.
  'cpp06-boss': { ...BOSS_RIG, waist: 25, stride: true, arm: { top: 15, bottom: 20, joint: 3 }, cloth: [], held: [[[16, 9, 22, 12], [16, 13, 23, 29]]] },
};

/** The blows drawn so far. The other bosses strike with the drawing they stand in, bent by their rig. */
const BLOWS: Readonly<Record<BossId, Blow>> = {
  'c01-boss': C01_BLOW,
  'c02-boss': C02_BLOW,
  'c03-boss': C03_BLOW,
  'c04-boss': C04_BLOW,
  'c05-boss': C05_BLOW,
  'c06-boss': C06_BLOW,
  'c07-boss': C07_BLOW,
  'c08-boss': C08_BLOW,
  'c09-boss': C09_BLOW,
  'c10-boss': C10_BLOW,
  'c11-boss': C11_BLOW,
  'c12-boss': C12_BLOW,
  'c13-boss': C13_BLOW,
  'c14-boss': C14_BLOW,
  'c15-boss': C15_BLOW,
  'c16-boss': C16_BLOW,
  'cpp01-boss': CPP01_BLOW,
  'cpp02-boss': CPP02_BLOW,
  'cpp03-boss': CPP03_BLOW,
  'cpp04-boss': CPP04_BLOW,
  'cpp05-boss': CPP05_BLOW,
  'cpp06-boss': CPP06_BLOW,
};

/** The boss as a fighter: its drawing, and its blow's, bent by its rig (a boss not drawn yet uses 무성객's, like its sprite). */
export function bossFigure(id: BossId): Figure {
  const { rows, pal } = bossSprite(id);
  const actor = actorFromSprite(rows, pal);
  const blow = Object.hasOwn(BLOWS, id) ? BLOWS[id] : undefined;
  const rig = (Object.hasOwn(BOSS_RIGS, id) ? BOSS_RIGS[id] : undefined) ?? C01_RIG;
  if (blow === undefined) return { frames: { stand: actor, windup: actor, dash: actor, swing: actor, strike: actor, kneel: actor }, rig, neon: BOSS_NEON };
  const bare = rows.map((row) => '.'.repeat(row.length));
  const frame = (patch: Patch): Drawing => drawing(rows, bare, [patch], pal);
  const windup = frame(blow.windup);
  return { frames: { stand: actor, windup, dash: windup, swing: frame(blow.swing), strike: frame(blow.strike), kneel: actor }, rig, neon: BOSS_NEON };
}
