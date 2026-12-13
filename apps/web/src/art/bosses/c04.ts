import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 잔류객(殘留客), the chapter 4 boss: a 혼돈문 ronin who hides behind the newline left in the input buffer, facing
 * left at the hero. A wide straw 삿갓 worn deep, its rim bound in verdigris, only the near end still lit; in its shadow
 * two pale glints and the chin. A long ink robe that drags behind him, a torn cloth lined in verdigris at the shoulder.
 * The near hand holds out a steel capsule; one drop leaves it 한지-pale and falls lit in verdigris neon. A verdigris
 * sash with 혼돈문's knot. What must read: the hat and the falling drop.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '........................................',
  '.................Ooq....................',
  '...............OOoooqq..................',
  '.............OOOOooooqqq................',
  '...........OOOOOoooooqqqqq..............',
  '..........OOOOOoooooooqqqqq.............',
  '........OOOOOOOooooooooqqqqqq...........',
  '......OOOOOOOOooooooooooqqqqqqq.........',
  '.....OOOOOOOOOooooooooooqqqqqqqq........',
  '...OOOOOOOOOOooooooooooooqqqqqqqqq......',
  '.OOOOOOOOOOOooooooooooooooqqqqqqqqqq....',
  '..nnnvvvvvvvvvvvvvvvvvvvvvvvvvvvwww.....',
  '...........xxxxxxxxxxxxx................',
  '...........xexxxxexxxxxx................',
  '...........xexxxxexxxxx.................',
  '............ssssssSSx.......hhhhhh......',
  '.............sssssSShii...hhhhvvvvhhh...',
  '............HHsssSShhhii.hhhvvvwwwwvvh..',
  '...........HHHhhhhhhhhhiihvvww.....wvvh.',
  '..........HHHHHhhhhhhhhiiiw..........w..',
  '.........HHHHhhhhhhhhhhiii..............',
  '.......HHHHhhhhhhhhhhhhiii..............',
  '......sHHHhhhhhiihhhhhhiii..............',
  '.....sssHhhhiiggggvvvvvwww..............',
  '.....tTs..vvvvvnvvvvvvvwww..............',
  '....ttTT..HHhhwvwhhhhhhhiii.............',
  '....ttTT..HHhhvhwhhhhhhhiii.............',
  '.....TT..HHHhhhhhhhhhhhhiiii............',
  '.........HHHhhhhhhhhhhhhiiii............',
  '.....p...HHHhhhhhhhhhhhhhiiii...........',
  '.........HHhhhhhhhhhhhhhhiiiii..........',
  '........HHHhhhhhhhhhhhhhhhiiiii.........',
  '.....n..HHHhhhhhhhhhhhhhhhiiiiii........',
  '.....n..HHHhhhhhhhhhhhhhhhhiiiiii.......',
  '........HHhhhhhhhhhhhhhhhhhiiiiiii......',
  '.........vvvvhhhhhhhhhhhhhhiiiiiiii.....',
  '.........ffKKKiihhhhh.hhhh.iii.iiii.....',
];

export const PAL: Readonly<Record<string, string>> = {
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  O: '#CDB37F', // straw, lit
  o: '#A18857', // straw (삿갓)
  q: '#75603D', // straw, shaded
  x: '#14141E', // the shadow under the brim
  e: '#E8F4EC', // the eyes' glint
  s: '#DDB795', // skin
  S: '#A67E62', // skin, shaded
  p: '#F6F0E2', // the drop as it leaves the capsule (한지빛)
  K: '#16171F', // soles and gloves
  f: '#8A7A5C', // straw sandals
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[4, 22, 8, 28], [5, 30, 5, 34]] as const;

/**
 * The blow: the capsule swung over and down, so what was left in it flies out.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -4,
      y: 4,
      rows: [
        '.tT...............',
        'ttTT..............',
        'ttTT..............',
        'ttTT..............',
        'ttTT..............',
        'ssss..............',
        'ssSS..............',
        '.sS...............',
        '....H.............',
        '...Hhhh...........',
        '..Hhhhh...........',
        '...hhhhh..........',
        '...hhhhhh.........',
        '....hhhhhhHHHH....',
        '.....hhhhhhhHHHHh.',
        '.....hhhhhhhhhhhhh',
        '......hhhhhhhhhhhi',
        '.......hiiihhhhhii',
        '...........iiiiii.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 13,
      rows: [
        'p..........................',
        '..p........................',
        'n....ttttss................',
        '....tttttsssH..............',
        '....TTTTTsSShhhHH..........',
        '.....TTTTSShhhhhhhHHHHHHHh.',
        '...........hhhhhhhhhhhhhhhh',
        '............ihhhhhhhhhhhhhi',
        '..............ihhhhhhhhhhii',
        '................hiiiiiiiii.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -11,
      y: 18,
      rows: [
        '....................HHHh.',
        '..................HHHHhhh',
        '................HHHHhhhhi',
        '...............HHhhhhhhii',
        '..............HHhhhhhiii.',
        '............HHHhhhiiii...',
        '............Hhhhhiii.....',
        '..........sshhhiii.......',
        '........tssshhii.........',
        '.......ttTsS.i...........',
        '......ttTTS..............',
        '...p.ttTT................',
        '.n...tTT.................',
        '.n..p....................',
        'p...n....................',
      ],
    }],
  },
};
