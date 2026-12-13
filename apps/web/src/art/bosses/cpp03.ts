import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 이거마(移居魔), the boss of the third chapter of C++, a fighter of 만상공방: the vector that grew. It moved to a bigger place,
 * and whoever kept the old address finds nobody there. A bearded porter in a persimmon-dyed coat leans under a brass house
 * bigger than he is: a roof of iron tiles, two walls of shutters folded shut, and the third side open and empty, its
 * shutters spread over his head like a fan, half way to folding up and moving again. Under its floor hangs the address
 * board, and its arrow points back the way he came. At the belt hangs 만상공방's owner's plate.
 * What must read: a man bent under a house that folds.
 */
export const ROWS: readonly string[] = [
  '.............M.......YMMMMMMMMMm........',
  '............MMM.....IIiIiiIiiIiiK.......',
  '........M.xMPPM....IIiiIiiIiiIiiiK......',
  '.......MpMMxppPM..IIiiIiiiIiiIiiiiK.....',
  '......MMpPMMxPPM.IIiiIiiiiIiiiIiiiiK....',
  '......MpPPpMMxPpMIiiIiiiiiIiiiiIiiiiKK.m',
  '.....xxPPPpPPMxPMiiIiiiiiiIiiiiiIiiiiKmm',
  '....MMMMxxxPPpMxxMMMMMMMMMMMMMMMMMmmmmm.',
  '....MPpPMMMxxxPMxxdddddddddddddddddddd..',
  '....MPpPPpPMMMMxxxxMMMMMMMMMMMMMMMMMm...',
  '...MMPpPPpPPpPPMMMMxxxxMPPPPPmMPPPPPm...',
  '...MmmmmmmmmmmmmmmpxxxxMpppppmMpppppm...',
  '................MxmxxxxYPPPPPmYPPPPPm...',
  '......hhhhhh....MxxxxxxMpppppmMpppppm...',
  '....hhhhhhhhhH..MxxxxxxMPPPPPmMPPPPPm...',
  '..WWWWWWWWWWWWWwMxxxxxxMpppppmMpppppm...',
  '..WWWWWWWWWWWWwwMxxxxxxMPPPPPmMPPPPPm...',
  '..wwwwwwwwwwwwHHMxxxxxxYpppppmYpppppm...',
  '..slllsssslllsHHMxxxxxxMPPPPPmMPPPPPm...',
  '..slessssslessSHMxxxxxxMpppppmMpppppm...',
  '..slessssslessSHdMMMMMMMmmmmmmmmmmmmd...',
  '..sslsssssslssSmdmmmmmmmddddddddddddd...',
  '..shhhsssshhhSSmdrrrrrrrrrqq....m...m...',
  '...hhhhhhhhRRRmdrrrrrrrrrrqq..YMMMMMMMm.',
  '...hhhhhhRRRRrmdrrrrrrrrrrqq..MWWWWxWWm.',
  '....hhhhRRRRrmdrrrrrrrrrrrqq..MWxxxxxWm.',
  '.....hhRRRRrrYMMMMMMmrrrrrqq..MWWWWxWWm.',
  '......RRRrrqqMxxxxmLmKKKKKKK..mmmmmmmmd.',
  '.....YMMmqqiiMxxxxmLmiiiiiii............',
  '....sYMMm.RRrmmmmmmmdrrrrrqq............',
  '...sssss.RRrrrrrrqqrrrrrrrqq............',
  '...sssssSIiiiiiK....qiiiiiiK............',
  '....sssSIiiiiK.......iiiiiiK............',
  '.......IiiiiK..........iiiiiK...........',
  '.......IiiiiK..........iiiiiK...........',
  '.......YMmmmd..........YMmmmd...........',
  '......IIiiiiK..........IIiiiK...........',
  '.....KKKKKKKK..........KKKKKKK..........',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#4F433E', // hair and beard
  H: '#2E2625', // hair, shaded
  s: '#D9B08C', // skin
  S: '#A87A5C', // skin, shaded
  l: '#1D1615', // lash and eye
  e: '#C6F24E', // the whites of the eyes: the works' lime neon (연둣빛 네온)
  W: '#EFE2C4', // the headcloth and the address board
  w: '#BBA988', // the headcloth, shaded
  R: '#C0703F', // coat, lit
  r: '#93492A', // coat (감물색)
  q: '#5E2D1E', // coat, shaded
  I: '#6A5F57', // cast iron and the roof, lit
  i: '#3D3532', // cast iron (무쇠): the roof, the trousers
  K: '#1B1717', // cast iron, deepest; soles
  Y: '#F8DC8C', // brass, its glint
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  P: '#8A5A3C', // the slats of a shutter
  p: '#5B3826', // the slats, shaded
  x: '#100C0B', // the empty house, the owner's empty slot, the mark on the board
  L: '#C6F24E', // the running lamp, lime neon
};

/** The open shutters, with the corner of the house they lie over. */
const CUT = [[0, 0, 18, 12]] as const;

/** That corner of the house: the eave, and the lintel of the empty side. */
const CORNER = {
  x: 13,
  y: 0,
  rows: [
    '......',
    '......',
    '......',
    '.....I',
    '....II',
    'Y.IIIi',
    'MMIIii',
    '.MMMMM',
    '...ddd',
    '...MMM',
    '...Mxx',
    '...Mxx',
    '...Mxx',
  ],
} as const;

/**
 * The blow: the shutters fold up into one pack over the roof, then snap open toward the hero, each leaf unfolding to twice
 * its length, and come down.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: [CORNER],
    draw: [{
      x: 12,
      y: -9,
      rows: [
        'YMMMMxMxm',
        'MpppmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'MpppmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'MpppmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'YMMMmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'MpppmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'MpppmxMxm',
        'MPPPmxMxm',
        'MPPPmxMxm',
        'MpppmxMxm',
        'mmmmmxmxd',
        '..xxxxxx.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: [CORNER],
    draw: [{
      x: -7,
      y: -7,
      rows: [
        '.........MM...............',
        '.........MMM..............',
        '........MPpM..............',
        '.......MPppPM.............',
        '......MPPpPPPM............',
        '....MMxmpPPPpPM...........',
        '....MMMxxPPpPPPM..........',
        '...MPPpMMxpPPPpPM.........',
        '...MPPpPPMMxPpPPMM........',
        '..MPPppPPpMMxxPmMMM.......',
        '..MPPpPPpPPPMMxxpPMM......',
        '..xxmpPPpPPpPPMMxPpMM.....',
        '.MMMMxxxPPPpPMMMMxxPM.....',
        '.MPPpMMMMxxxxmpPPMMxxM....',
        '.MPPpPPpPMMMMxxxxPPMMxM...',
        '.MPPpPPpPPpPMMMMMxxxxMxx..',
        '.MPPpPPpPPpPMpPPpMMMMMxxx.',
        'MPPpPPpPPpPPmpPPpPPpPMMMMM',
        '.mmmmmmmmmmmmmmmmmmmmmmmmp',
        '.........................m',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: [CORNER],
    draw: [{
      x: -11,
      y: -4,
      rows: [
        '.....MMM......................',
        '.....MPMM.....................',
        '....MPPPpMM...................',
        '....MPPpPPpMM.................',
        '...MPPPpPPpPPM................',
        '...MPPpPPppPPpMM..............',
        '.M..xmmPPpPPpPPPMM............',
        '.MMMMM.xxmPPpPPpPMMM..........',
        '.MpPPpMMMMxxxPPpmPpMM.........',
        '.MpPPpPPpPMMMMxxxppPPMM.......',
        '.MpPPpPPpPPpPPMMMMxxxPPMM.....',
        '.MpPPpPPpPPpPPpMPpMMMMxxxM....',
        'MpPPPpPPpPPpPPpmPpPPpPMMMMxx..',
        'MmxxxxxxxxxxxxxxxxxxxxxxxxxxxM',
        'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMp',
        'MpPPpPPpPPpPPPpMPpPPpPPpPmmmmm',
        '.MpPPpPPpPPpPPpmPpPPmmmmm.....',
        '.MpPPpPPpPPpPPpmmmmm..........',
        '.MpPPpPPpPPmmmmm..............',
        '.MpPPpPmmmm...................',
        '.Mmmmmm.......................',
        '.M............................',
      ],
    }],
  },
};
