import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 쌍갈래 검마, the chapter 5 boss: a 혼돈문 swordsman who blurs every fork in the road like an unpaired else,
 * facing left at the hero. Black hair in a high tail flying back, a headband half seal red and half verdigris, its two
 * torn ties under the hair. His robe parts down the middle, seal red in front and verdigris behind, belted in ink with
 * 혼돈문's knot. In a wide stance he spreads two light-swords: the near one raised high toward the hero in seal neon,
 * the far one held out low behind him in verdigris neon. What must read: the two swords splitting apart.
 */
export const ROWS: readonly string[] = [
  'N.......................................',
  'NN.........................dddddd.......',
  '.MN......................dddddddddd.....',
  '.NMN.........ddddddddd.dddddyyyydddddd..',
  '..NMN.......ddyyyddddddddddyyyydddddddd.',
  '...NMN.....ddyyydddddddddddddddddd.ddddd',
  '...NMN....rrrrrrrvvvvvvvdddddd.dddd...dd',
  '....NMN...dsddsssdddddddggvvvg...ddd....',
  '.....NMN..lllsssllllsddd.vvvvvvvg.dd....',
  '.....NMN..elssssslesSdd...vww.wvvv......',
  '......NG..elssssslesSdd....w....ww......',
  '.....GGb..ssssssssSSdd..................',
  '......b....sssssssSd....................',
  '....ss......sssssSS.....................',
  '....sssR.....ssSS.......................',
  '.....ssRRR....RRRrrvvvv.................',
  '......RRRRrr.RRRrrrvvvvwvvvw............',
  '.......RRrrrrRRrrrrvvvvwwvvvww..........',
  '........rrrrrRrrrrrvvvvwwvvvvww.........',
  '.........rrrRRrrrrrvvvvww.vvvvww........',
  '............RRrrrrrvvvvww...vvss........',
  '.............Rrrrrrvvvvw.....ssG........',
  '.............iiiiiiiiiii......Gb........',
  '.............vvviiiiiiii.....Gbnn.......',
  '............Rvnvrrrvvvvww......nmn......',
  '............Rwvwrrrvvvvww.......nmn.....',
  '...........RRvrwrrrvvvvwwwii.....nmn....',
  '...........RRRrrrrqwvvvwwwiii....nmn....',
  '..........HRRrrrrqq.wvvvwwhiii....nmn...',
  '..........HRRrrrq....wvvwwhhiii....nmn..',
  '.........HHhrrqh.......wwhhhhiii...nmn..',
  '.........HHhhhh...........hhhiii....nmn.',
  '.........Hhhhh.............hhhii.....nn.',
  '.........hhhh...............hhii......n.',
  '.........hhhi...............hiii........',
  '.........KKKK...............KKKK........',
  '........KKKKK...............KKKKK.......',
  '........KKKKKK..............KKKKKK......',
];

export const PAL: Readonly<Record<string, string>> = {
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // verdigris neon (녹청 네온)
  K: '#16171F', // soles and gloves
  s: '#EFCDB0', // skin
  S: '#BE9478', // skin, shaded
  l: '#1B161E', // lash and eye
  e: '#F6F0E2', // the whites of the eyes
  d: '#221D28', // hair
  y: '#393240', // hair, lit
  R: '#C04A42', // seal red, lit
  r: '#9A2C2A', // seal red (인주): the front half of the robe
  q: '#6A1F23', // seal red, shaded
  N: '#FF4A5C', // the near blade (인주 네온)
  M: '#FFC2C4', // the near blade's core
  m: '#D8FFEF', // the far blade's core
  G: '#E0B04E', // the guards (금박)
  b: '#A87F3E', // the guards, shaded (놋쇠)
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 0, 8, 14], [4, 13, 11, 19]] as const;

/**
 * The blow: the near sword goes back over his head and comes down in one cut. The far one waits.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: 3,
      y: -5,
      rows: [
        '............N.',
        '.........NMM..',
        '........NMM...',
        '......NNMNN...',
        '.....NNMNN....',
        '....NMMNN.....',
        '...NMMN.......',
        '.G.MNN........',
        '.GG.N.........',
        '.sGb..........',
        'sss...........',
        'sss...........',
        '.sSr..........',
        'Rrrrr.........',
        '.rrrr.........',
        '.rrrr.........',
        '.rrrrr........',
        '.rrrrr........',
        '..rrrr........',
        '..rrrrrRRR....',
        '..rrrrrrrrRRR.',
        '..rrrrrrrrrrrr',
        '...rqrrrrrrrrq',
        '......qqqrrrqq',
        '.........qqqq.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -11,
      y: 2,
      rows: [
        'N.N.........................',
        '.MNN........................',
        '.NMMN.......................',
        '..NMMN......................',
        '...NMMN.....................',
        '....NMMN....................',
        '.....NNMNGG.................',
        '......NNM.G.................',
        '.......NGsss................',
        '.......GGsss.R..............',
        '.........ssSRRrRR...........',
        '...........RrrrrrrRR........',
        '............rrrrrrrrrRRR....',
        '.............qrrrrrrrrrrRRR.',
        '...............qrrrrrrrrrrrr',
        '.................rqrrrrrrrrq',
        '....................qqqrrrqq',
        '.......................qqqq.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -12,
      y: 15,
      rows: [
        '........................RRRR.',
        '......................RRRRrrr',
        '...................RRRRrrrrrq',
        '.................RRRrrrrrrrqq',
        '...............RRRrrrrrrqqqq.',
        '..........G...RRrrrrrqqqqq...',
        '..........GssRrrrrqqqq.......',
        '..........Gsssrrqqq..........',
        '........N.bssS.q.............',
        '......NNMM.b.................',
        '....NNMMMN...................',
        '..NNMMNNN....................',
        '..MMNNN......................',
        'NMNNN........................',
      ],
    }],
  },
};
