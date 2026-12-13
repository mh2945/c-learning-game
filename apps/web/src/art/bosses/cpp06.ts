import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 공심쌍마(共心雙魔), the boss of the sixth chapter of C++, two fighters of 만상공방: the shallow copy, two objects that hold
 * the same pointer. Two slim bodies of brass tube, hair in two knots, a waistcoat and wide trousers: the second is the first
 * again, cell for cell, 21 columns on, and neither is a ghost. Between them hangs their one power core, a hand of each on it, a
 * copper pipe from each belly to it. 만상공방's owner's plate hangs under the core and not at either belt: its empty slot asks
 * whose the heart is, and both swear it is theirs.
 * What must read: two exactly alike, and one heart between them.
 */
export const ROWS: readonly string[] = [
  '....hhh....hhh...........hhh....hhh.....',
  '...hhhhh..hhhhH.........hhhhh..hhhhH....',
  '...hhhhH..hhhhH.........hhhhH..hhhhH....',
  '....hhH....hhH...........hhH....hhH.....',
  '....WWWhhhhWWW...........WWWhhhhWWW.....',
  '...hhhhhhhhhhhH.........hhhhhhhhhhhH....',
  '..hhhhhhhhhhhhHj.......hhhhhhhhhhhhHj...',
  '..hhsshhsshhshHj.......hhsshhsshhshHj...',
  '..hslllsslllsHHj.......hslllsslllsHHj...',
  '..hslessslessHHj...MMm.hslessslessHHj...',
  '...slessslesSHH...YMMmd.slessslesSHH....',
  '...sslsssslsSHj...NNNN..sslsssslsSHj....',
  '...sccsssccsSj...NPPPPN.sccsssccsSj.....',
  '....sssssssSS...NPGGPPNN.sssssssSS......',
  '......sSSS......NPGGGPPN...sSSS.........',
  '.....YMVVWWVvY..NPGGGPPN..YMVVWWVvY.....',
  '....YMmVVWVVvMMmNPPGPPNu.YMmVVWVVvMMm...',
  's..YMmVVVWVvvnMMmsPPPsu.YMmVVVWVvvnMMm.s',
  'ss.MMmVVVWVvvn.MMssNuss.MMmVVVWVvvn.MMss',
  'sssMm..VVWVvn..mMsYMMmdsMm..VVWVvn..mMss',
  '.SSMm..MYMMmYM..SS.MMmSSMmMYMYMMmd...SS.',
  '.......mmmmdMCCC..YMmd..CCCMmmmmdd......',
  '.......MYMMmdkkCCC.Mm.CCCkk.MYMMmd......',
  '.......iiiiii..kkCCCCCCkk...iiiiii......',
  '......WWWWWwwo...kkCCkk....WWWWWwwo.....',
  '.....WWWWWWwwwo....Cm.....WWWWWWwwwo....',
  '.....WWWWoWWwwo.YMMMMMMm..WWWWoWWwwo....',
  '....WWWWo.oWWwwoMxxxxmLm.WWWWo.oWWwwo...',
  '....WWWwo..oWwwwMxxxxmLm.WWWwo..oWwwwo..',
  '....wwwo....owwommmmmmmd.wwwo....owwo...',
  '....YMMm....YMMm.........YMMm....YMMm...',
  '....MMMd....MMMd.........MMMd....MMMd...',
  '.....mm......mm...........mm......mm....',
  '.....Mm......Mm...........Mm......Mm....',
  '.....Mm......Mm...........Mm......Mm....',
  '.....Mm......Mm...........Mm......Mm....',
  '...MMMMm...MMMMm........MMMMm...MMMMm...',
  '...KKKKK...KKKKK........KKKKK...KKKKK...',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#4B3D44', // hair (옻칠)
  H: '#33282F', // hair, shaded
  j: '#211820', // hair, in its own shadow
  s: '#F3E3C4', // face and hands (상아)
  S: '#C9A982', // face and hands, shaded
  c: '#E9A79A', // blush
  l: '#1D1615', // lash and eye
  e: '#C6F24E', // the whites of the eyes: the works' lime neon (연둣빛 네온)
  V: '#8E3A50', // waistcoat, lit
  v: '#6B2A40', // waistcoat (팥죽색)
  n: '#481A2E', // waistcoat, shaded
  W: '#F4EBD8', // trousers and ties, lit
  w: '#CDB99A', // trousers, shaded
  o: '#96805F', // a fold
  Y: '#F8DC8C', // brass, its glint
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  i: '#37302D', // the belt
  K: '#1B1717', // soles
  x: '#100C0B', // the owner's empty slot
  L: '#C6F24E', // the running lamp, lime neon
  C: '#C87848', // the pipe (구리)
  k: '#7E4224', // the pipe, shaded
  N: '#FF5CC8', // the power core, rose neon (진분홍 네온)
  P: '#FFB4E6', // the core, inside
  G: '#FFF6FC', // the core, its heart
  u: '#B23A88', // the core's shaded rim
};

/** The first one's near arm, and the waistcoat beside it. */
const NEAR = [0, 15, 6, 20] as const;
const SIDE = {
  x: 6,
  y: 16,
  rows: [
    'V',
    'V',
    'V',
  ],
} as const;

/** What is between them, with the hands on it, and the second one's far arm. */
const BETWEEN = [[16, 9, 22, 12], [16, 13, 23, 14], [13, 15, 27, 29], [34, 15, 39, 20]] as const;

/** The two bodies there without it. */
const BODIES = {
  x: 13,
  y: 16,
  rows: [
    'n.............V',
    'n.............V',
    'n.............V',
    '...............',
    '...............',
    '...............',
    '...............',
    '...............',
    'o.............W',
    'wo...........WW',
    'wo...........WW',
    'wwo.........WWW',
    'wwwo........WWW',
    'wwo.........www',
  ],
} as const;
const SHOULDER = {
  x: 34,
  y: 16,
  rows: [
    'n',
    'n',
    'n',
  ],
} as const;

/** The first one's far hand, left behind open when the core is pulled out of it. */
const LEFT = {
  x: 13,
  y: 15,
  rows: [
    'Y.......',
    'MMm.....',
    '.MMMYs.s',
    '..mmMsss',
    '....msss',
    '.....SS.',
  ],
} as const;

/**
 * The blow: the first strikes with the open hand, up, out and down, while the second pulls the core away and folds both
 * arms round it. The first one's pipe is pulled straight.
 */
export const BLOW: Blow = {
  windup: {
    cut: [NEAR],
    under: [SIDE],
    draw: [{
      x: -4,
      y: -4,
      rows: [
        '..s.s......',
        '..s.s.s....',
        '..sssss....',
        's.ssssS....',
        '.sssssS....',
        '..sssS.....',
        '...YM......',
        '...YMm.....',
        '...MMm.....',
        '...MMm.....',
        '...MMm.....',
        '..YMMMm....',
        '..MMMMm....',
        '..MMMmm....',
        '...MMm.....',
        '...YMMm....',
        '....MMm....',
        '....YMMm...',
        '.....MMMYM.',
        '......MMMMm',
        '.......mmmm',
      ],
    }],
  },
  swing: {
    cut: [NEAR, ...BETWEEN],
    under: [SIDE, BODIES, SHOULDER, LEFT, {
      x: 12,
      y: 20,
      rows: [
        'YM...............',
        'MCCCC..........CC',
        '.kkCCCCC.Mm..CCCk',
        '...kkkCCCCCCCCkk.',
        '......kkkCCkkk...',
        '.........Cm......',
      ],
    }],
    draw: [{
      x: -10,
      y: 11,
      rows: [
        '..s..............',
        '...s.............',
        'ssssss...........',
        '.ssssYMM.........',
        'sssssMMMMMYMM....',
        '..SS..mmMMMMMMMM.',
        '........mmMmYMMMM',
        '.............mmmm',
      ],
    }, {
      x: 18,
      y: 11,
      rows: [
        '...MMm.............',
        '..YMMmd............',
        '..NNNN.............',
        '.NPPPPN............',
        'NPGGPPNNYM......Y..',
        'NPGGGPPNMm......MMm',
        'NPGGGPPNm........MM',
        'NPPGPPsum.ss...YMMm',
        '.NPPPssm.sssMMMMm..',
        '..NNusSm..SSmmm....',
        '..YMMmd............',
        '...MMm.............',
        '...................',
        '...................',
        '...................',
        'YMMMMMMm...........',
        'MxxxxmLm...........',
        'MxxxxmLm...........',
        'mmmmmmmd...........',
      ],
    }],
  },
  strike: {
    cut: [NEAR, ...BETWEEN],
    under: [SIDE, BODIES, SHOULDER, LEFT, {
      x: 12,
      y: 20,
      rows: [
        'YM.............',
        'MCCCC..........',
        '.kkCCCCC.......',
        '...kkkCCCCCMmCC',
        '......kkkCCCCCk',
        '.........kkCm..',
      ],
    }],
    draw: [{
      x: -9,
      y: 15,
      rows: [
        '..............YM.',
        '............YMMMm',
        '...........MMMmm.',
        '..........YMMm...',
        '.........YMMm....',
        '........YMMMm....',
        '........MMMm.....',
        '.......YMmm......',
        '......YMMm.......',
        '.s....MMm........',
        '.ss.sMMm.........',
        '..ssssS..........',
        '.sssssS..........',
        'sssssSS..........',
        '..ssss...........',
        '.ss.ss...........',
        '.s..s............',
      ],
    }, {
      x: 18,
      y: 13,
      rows: [
        '.....MMm...........',
        '....YMMmd..........',
        '....NNNNYM......Y..',
        '...NPPPPNm......MMm',
        '..NPGGPPNN.......MM',
        '..NPGGGPss.....YMMm',
        'ssNPGGGPPs.YMMMMm..',
        'sssPPGPPNs.mmmm....',
        '.sSNPPPsss.........',
        '....NNuuSS.........',
        '....YMMmd..........',
        '.....MMm...........',
        '...................',
        '..YMMMMMMm.........',
        '..MxxxxmLm.........',
        '..MxxxxmLm.........',
        '..mmmmmmmd.........',
      ],
    }],
  },
};
