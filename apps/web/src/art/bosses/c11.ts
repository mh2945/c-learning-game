import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 축지객(縮地客), the chapter 11 boss, a fighter of 망각곡 who lies about the length of a step, the unit of pointer
 * arithmetic, facing left at the hero. An old master with white brows and a long white beard that streams back over his
 * shoulder, a mugwort robe whose tail flies behind, one flat hand thrust out. He leans into a glide, his feet a stride
 * too far apart, and under each boot turns a steel wheel with a lit hub. The belt carries 망각곡's strip of eight lights,
 * here 0011 0001, the bits of the character '1', the chapter's last digit. What must read: the wheels and the stride.
 */
export const ROWS: readonly string[] = [
  '..............AAa.......................',
  '.............AAAaa......................',
  '..............TD........................',
  '..........sssAAAaaa.....................',
  '.........sssssAAAaaa....................',
  '........sssssssAAAaaa...................',
  '.......AAAssAAAsAAaaab..................',
  '........lllsllllsSaaab..................',
  '........elssselsSsaab...................',
  '........elssselsSSaab...................',
  '........ssssssSSSSab....................',
  '........AAssAAAAAaa.....................',
  '.........AAAAAAAAAAAaa..................',
  '..........AAPPpAAAAAAAAaaaa.............',
  '......PPPPPPPppAAAAAAAAAAAaaaa..........',
  '.ssTPPPPPpppppqaAAAAAAaaaaaaabb.........',
  'ssssTPPpppppqqpppaaaaaaabbb.............',
  '.sSSDqqqqqqqPpppppppaabbbbbbqq..........',
  '............PPppppppppqqqpppqqqqq.......',
  '.............ttttttttttTTppppppqqqqqq...',
  '.............TwwnnwwwnTTDppppppppqqqqqqq',
  '.............TTTTTTTTTTDDhipppppqqqqq...',
  '...........HHhhhhhhhhhhhhhiippqqqqqqq...',
  '.........HHHhhhhhhhhhhhhhhhiiiqq........',
  '.......HHHhhhhhhh..hhhhhhhhhiiii........',
  '......HHhhhhh.........hhhhhhhiiii.......',
  '.....gvvvhh.............hhhhhivvw.......',
  '....ggvvw.................hhiivvvw......',
  '..KKKKvvw....................KKKvvw.....',
  '.KKKKKKKK....................KKKKKKKK...',
  'ttTTTTTTD...................ttTTTTTTD...',
  '..tKKKKD......................tKKKKD....',
  '.tKKTTKKD....................tKKTTKKD...',
  '.tKTnnTKD....................tKTnnTKD...',
  '.TKTnnTKD....................TKTnnTKD...',
  '.TKKTTKKD....................TKKTTKKD...',
  '..DKKKKD......................DKKKKD....',
  '...DDDD........................DDDD.....',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#B8AC62', // robe, lit
  p: '#857C45', // robe (쑥빛)
  q: '#574F2F', // robe, shaded
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // boots, and the dark inside the wheels
  A: '#DAD6D2', // white hair and beard, lit
  a: '#A39DA3', // white hair and beard
  b: '#6F6A76', // white hair and beard, shaded
  s: '#DDB492', // skin
  S: '#A87B5E', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFF3C4', // the eyes' glint
};

/** The hand he thrusts out, drawn in, and the front leg, which strikes. */
const CUT = [[0, 13, 11, 17], [0, 22, 13, 37]] as const;

/**
 * The blow: a kick longer than a leg should reach, and the wheel comes down at the end of it.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -4,
      y: -3,
      rows: [
        '.tKKKKD................',
        'tKKTTKKD...............',
        'tKTnnTKD...............',
        'TKTnnTKD...............',
        'TKKTTKKD...............',
        '.DKKKKD................',
        '..DDDD.................',
        'tTTTTTTD...............',
        'KKKKKKKK...............',
        '..KKKKK................',
        '..KKKKK................',
        '..KKKKKK...............',
        '...KKKKK...............',
        '...KKKKKv..............',
        '...gKKKvw..............',
        '....vwwwh..............',
        '....whhhh.........P....',
        '....hhhhhh......PPPp...',
        '.....hhhhh.ss.PPPpppq..',
        '.....hhhhhhsssPpppqq...',
        '......hhhhhSSSppqqq....',
        '......hhhhhh.pqqq......',
        '......hhhhhh...........',
        '.......hhhhhH..........',
        '.......hhhhhhHHHH......',
        '........hhhhhhhhhHHH...',
        '........hhhhhhhhhhhhHh.',
        '.........hihhhhhhhhhhhh',
        '...........iiihhhhhhhhi',
        '..............iiihhhhii',
        '.................iiiii.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 10,
      rows: [
        '.......tK........................',
        '.tKKKKDTK........................',
        'tKKTTKKDK........................',
        'tKTnnTKDKKKKK...............P....',
        'TKTnnTKDKKKKKK............PPPp...',
        'TKKTTKKDKKKKKKwH.....ss.PPPpppq..',
        '.DKKKKDTKKKKKKhhhH...sssPpppqq...',
        '..DDDD.DKKKKKwhhhhhH.SSSppqqq....',
        '..........gvvwhhhhhhhH.pqqq......',
        '...........vwhhhhhhhhhHH.........',
        '...............hhhhhhhhhHH.......',
        '................hhhhhhhhhhhH.....',
        '..................hhhhhhhhhhhHH..',
        '....................hhhhhhhhhhhh.',
        '......................hhhhhhhhhhh',
        '........................ihhhhhhhi',
        '..........................ihhhhii',
        '............................ihii.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 13,
      rows: [
        '............................P....',
        '..........................PPPp...',
        '.....................ss.PPPpppq..',
        '.....................sssPpppqq...',
        '.....................SSSppqqq....',
        '.......................pqqq......',
        '.................................',
        '.................................',
        '.................................',
        '....................HHHHHHHHH....',
        '.................HHHHHhhhhHHHHHh.',
        '.......tK...vwHHHHHhhhhhhhhhhhhhh',
        '.......TK.KKKvwHhhhhhhhhhhhhhhhhi',
        '.tKKKKDTKKKKKKwhhhhhiiiiiihhhhhii',
        'tKKTTKKDKKKKKKwhiiiii...iiiiiiii.',
        'tKTnnTKDKKKKKKvwi................',
        'TKTnnTKDKKKKKg...................',
        'TKKTTKKDKKKK.....................',
        '.DKKKKDDK........................',
        '..DDDD...........................',
      ],
    }],
  },
};
