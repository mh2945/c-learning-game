import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 잔영귀(殘影鬼), the boss of the second chapter of C++, a fighter of 만상공방: the reference to a variable that is gone. The
 * name still works, and nobody is there. A lantern between his feet throws a fighter up in light: long hair tied high,
 * a wide-sleeved robe, one hand held out to call you. He is an outline and nothing else, so the street shows through
 * him; the inner stroke on the side away from the light gives the line a brush's weight, and its corners are filled, so
 * that it holds when the rows of a leaning body slip apart. Behind him stands the fainter outline of a moment ago. Only
 * the lantern and 만상공방's owner's plate, hanging where a belt would be, are solid. What must read: a person's outline in
 * light, with no one in it.
 */
export const ROWS: readonly string[] = [
  '..................OOO.....qqq...........',
  '.................Oa.OOOOOO..bqqqqq......',
  '...........OOOOOOa..o....OO......bq.....',
  '.........OOa.....o..oOOa..aOO.qb..bqq...',
  '........Oa........OOo..OOa..aO.qqb..bq..',
  '.......Oa......oo...oO...Oa..oO..qb..bq.',
  '.......O......oo.o...oO...Oa.oO...qb..q.',
  '.......O.....oo...o..oO....O.oO....q.bq.',
  '.......O...ooo....o..oO....OoO.....qbq..',
  '.......Oooo........o.oO.....OO......qq..',
  '.......O............ooO.....O.q.....q...',
  '.......OaOOO..OOO...oO.......q..........',
  '........O.ee...ee..oO......bq...........',
  '........Oaee...ee..O.......q............',
  '..OO.....Oae....e.OO......bq............',
  '..OaO.....OOa...aOO.....bqq.............',
  'OOO.O...OOO.OOOOO.OO...bq.qq............',
  'O...aOOOa...o..o...aOO.q...bqq..........',
  'Ooo..........oo......aO......bq.........',
  'Oa...........o.....O..oO......qq........',
  '.OOOOO.......o.....oO..oO......qq.......',
  '.....O.....O.o.....oO..oO......qq.......',
  '.....Oa...oO.o.....oO...oOO.....qqq.....',
  '......O...oO..o....oO...oOaOO...qbbqq...',
  '......Oa.oO...o....oO....OooaO...q..bq..',
  '.......OOO.YMMMMMMm.O....O..oO...q..bq..',
  '...........MxxxxmLm.O....OOOO....qqqq...',
  '..........OMxxxxmLmoO...................',
  '........OOammmmmmmd.oOO.....bqq.........',
  '......OOa..o......o...oOO.....bqq.......',
  '.....Oa....o......o.....oO......bq......',
  '.....O....o........o....oO.......q......',
  '.....O....o.WWWWWW.o.....oO......bq.....',
  '....Oa....o..MMmm..o.....oO.......q.....',
  '....OOOOOOOOYMMMmmOOOOOOOOO.b....bq.....',
  '....O...oO..MxWWxm..O...oO..q....q......',
  '...Oa...oO.qMxWWxm..O....oO.q....bq.....',
  '..OOOOOOOO.YMMMMMmd.OOOOOOOO.qqqqqqq....',
];

export const PAL: Readonly<Record<string, string>> = {
  O: '#DDE7FF', // the outline: light and nothing in it (서릿빛)
  o: '#8798EE', // its inner stroke, which glows
  a: '#95A6F0', // its corners
  q: '#6370BC', // the outline he left, fading
  b: '#4B5698', // the corners of the old outline
  e: '#C6F24E', // the eyes, the works' lime neon (연둣빛 네온)
  W: '#FFFFFF', // the lantern's light
  Y: '#F8DC8C', // brass, its glint
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  x: '#100C0B', // the owner's empty slot, and the dark in the lantern
  L: '#C6F24E', // the running lamp, lime neon
};

/** The calling arm, the old outline and the lantern: what a blow moves. */
const CUT = [[0, 13, 8, 25], [9, 16, 10, 20], [9, 21, 10, 25], [26, 0, 33, 1], [30, 2, 37, 4], [33, 5, 38, 9], [29, 10, 36, 11], [23, 12, 30, 18], [30, 19, 37, 26], [28, 28, 35, 37], [11, 32, 18, 37]] as const;

/** The edge of the breast and the robe's fold, where the arm was. */
const BREAST = {
  x: 8,
  y: 16,
  rows: [
    '..O.OOOO',
    '...O....',
    '...O....',
    '...O....',
    '...O....',
    '...O....',
    '...O....',
    '...O....',
    '...O....',
  ],
} as const;
/** The old outline, drawn in close behind him. */
const CLOSE = {
  x: 20,
  y: 1,
  rows: [
    '.......qqq.....',
    '.........bq....',
    '..........bqq..',
    '............bq.',
    '.............bq',
    '..............q',
    '.............bq',
    '...........qbq.',
    '......q.....qq.',
    '.....bq.....q..',
    '....bq.........',
    '...bq..........',
    '...q...........',
    '..bq...........',
    'bqq............',
    '..qq...........',
    '...bqq.........',
    '.....bq........',
    '......qq.......',
    '.......qq......',
    '.......qq......',
    '.........qq....',
    '..........bqq..',
    '............bq.',
    '............bq.',
    '..........qqq..',
    '....q..........',
    '.....qq........',
    '......bqq......',
    '........bq.....',
    '.........q.....',
    '.........bq....',
    '..........q....',
    '.........bq....',
    '.........q.....',
    '.........bq....',
    '.........qqq...',
  ],
} as const;
/** The old outline left standing where he was, with the lantern at its feet. */
const LEFT = {
  x: 23,
  y: 0,
  rows: [
    '..........qqq..........',
    '.........qb.bqqqqq.....',
    '......qqqb.......bq....',
    '............bqqb..bqq..',
    '............q..qqb..bq.',
    '............bq...qb..bq',
    '.............bq...qb..q',
    '..............q....q.bq',
    '..............q....qbq.',
    '..............q.....qq.',
    '.............bq.....q..',
    'b...........bq.........',
    'q..........bq..........',
    'qb.........q...........',
    '.qb.......bq...........',
    '..q.....bqq............',
    'qqb....bq.qq...........',
    'b.....bq...bqq.........',
    '.....bq......bq........',
    '.....q.....q..qq.......',
    '.....q.....qq..qq......',
    '.....q.....qq..qq......',
    '...........qq...qqq....',
    '...........qq...qbbqq..',
    '...........qq....q..bq.',
    '........qqqbq....q..bq.',
    '............q....qqqq..',
    '............q..........',
    '............bqq........',
    '..............bqq......',
    '................bq.....',
    '.................q.....',
    '.................bq....',
    '..................q....',
    '.....qqqqqqqb....bq....',
    '............q....q.....',
    '............q....bq....',
    '............qqqqqqqq...',
  ],
} as const;
const LANTERN = [
  '.WWWWWW.',
  '..MMmm..',
  '.YMMMmm.',
  '.MxWWxm.',
  '.MxWWxm.',
  'YMMMMMmd',
] as const;
/** The hem of the robe, over the lantern's light. */
const HEM = {
  x: 11,
  y: 34,
  rows: [
    'OOOOOOOO',
  ],
} as const;

/**
 * The blow: the two outlines draw together as the hand goes up; then he runs out of himself, the hand swung out and down,
 * and the old outline stays behind with the lantern that throws it.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: [BREAST, { x: 11, y: 32, rows: LANTERN }, HEM, CLOSE],
    draw: [{
      x: -1,
      y: -8,
      rows: [
        '..OOO.......',
        '.OaoaOO.....',
        '.O.o.oaO....',
        '.O.....O.O..',
        '.O.....OOaO.',
        '.Oa.....aO..',
        '..O....OO...',
        '..O...oO....',
        '.OOOOOO.....',
        'Oa....O.....',
        'O.....O.....',
        'O.....O.....',
        'O.....O.....',
        'O.....O.....',
        'O.....O.....',
        'O.....O.....',
        'O.....O.....',
        'Oa....O.....',
        '.O....O.....',
        '.Oa...O.....',
        '..Oa..aOa...',
        '...Oa...Oa..',
        '....Oa...O..',
        '.....OOa..OO',
        '.......OOa..',
        '.........OOO',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: [BREAST, { x: 26, y: 32, rows: LANTERN }, HEM, LEFT],
    draw: [{
      x: -13,
      y: 9,
      rows: [
        '.....OO..................',
        '....OaaO.................',
        '.OOOO..O.................',
        'Oa.....OOO...............',
        'Ooo......aOOOOOO.........',
        'O.........O....aOOOO.....',
        'Ooo.......O........aOOa..',
        'Oa....aOOOO...........OOa',
        '.OOOOOO...aO.............',
        '...........OO......o..O..',
        '............OO....OOOOa..',
        '.............aOOOOa......',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: [BREAST, { x: 26, y: 32, rows: LANTERN }, HEM, LEFT],
    draw: [{
      x: -11,
      y: 16,
      rows: [
        '..................OOOOa',
        '...............OOOa....',
        '.............OOa.......',
        '...........OOa.........',
        '.........OOa......O....',
        '........Oa........O....',
        '.....OOOO........Oa....',
        '....Oa..OO......Oa.....',
        'OO.Oa....aO....Oa......',
        'OaOO......aOOOOa.......',
        'Oa.......aO............',
        '.O......aO.............',
        '.O.o.o.aO..............',
        'Oao.o.aO...............',
        'O..o.aO................',
        'Oa..aO.................',
        '.OOOO..................',
      ],
    }],
  },
};
