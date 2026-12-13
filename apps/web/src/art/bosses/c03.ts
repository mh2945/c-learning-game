import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 역산마(逆算魔), the chapter 3 boss: a broad 혼돈문 giant who twists precedence, overflow and the sign of a
 * remainder, facing left at the hero. A small bun in a brass ring, a thick black beard, small fierce eyes; an open
 * verdigris vest over a bare chest, a steel guard on the far shoulder, a torn ink cloth flying back. His near fist
 * holds up a brass abacus upside down, the beam low, its counted beads lit in verdigris neon. Cables wound round the
 * waist for a belt, 혼돈문's knot tied over them. What must read: the abacus held upside down.
 */
export const ROWS: readonly string[] = [
  '....................ddd.................',
  '...................ddddd................',
  '....................GGb.................',
  'GGGGGGGGGGGGb....dddddddd...............',
  'GxTxxTxxTxxTb...dddddddddd..............',
  'GnnxBBxBBxnnb..ddddddddddd..............',
  'GBBxnnxBBxnnb..aadaaadddddd.............',
  'GBBxBBxnnxBBb..llllallllddd.............',
  'GxTxxTxxTxxTb..aaaaaaasSddd...hhhhh.....',
  'bbbbbbbbbbbbb..elaaalesSddd.hhhvvvhh....',
  'GnnxxTxnnaaaa..elaaalesSdddhhvvwwwvvhh..',
  'GxTxBBxxTssss..aaaaaaasSdddvvw.....wvh..',
  'bbbbbbbbbaaaS..dddddddddddd.............',
  '.........assS..ddddddddddd...tttTTT.....',
  '.........aasssvvdddddddddvvwtttTTTTD....',
  '..........asssvvadddddddvvvttTTTTTDD....',
  '..........aassvvaadddddsSvvTTTTTTDDD....',
  '...........assvvaaaaasssSvvvTTTDDDD.....',
  '...........gvvvvaaaaasssSvvvvDDDDDS.....',
  '............vvvvaaaassssSvvvwwaassSS....',
  '............vvvvaaaasssSSvvvwwaassSS....',
  '............vvvvaaassssSSvvww.aassSS....',
  '............cCCcccCCcccCCcccc..KKKK.....',
  '............vvvcCCccccCCccccc..KKKK.....',
  '............vnvccccCCccccCCcc..aasS.....',
  '...........HwvwhhhhhhhhhhhhiiiaassSS....',
  '...........HvhwhhhhhhhhhhhhhiiiassS.....',
  '..........HHHhhhhhhhhhhhhhhhiiissS......',
  '..........HHhhhhhhhhiihhhhhhhiii........',
  '.........HHHhhhhhhhi..hhhhhhhiii........',
  '.........HHhhhhhhhi....hhhhhhhiii.......',
  '.........HHhhhhhhi......hhhhhhiii.......',
  '........HHHhhhhhhi......hhhhhhhii.......',
  '........HHhhhhhhi........hhhhhhii.......',
  '.........iiiiiiii........iiiiiii........',
  '.........KKKKKKKK........KKKKKKK........',
  '........KKKKKKKKK........KKKKKKKK.......',
  '.......KKKKKKKKKK........KKKKKKKK.......',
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
  D: '#3A404F', // steel, shaded
  K: '#16171F', // soles and gloves
  a: '#E9BC97', // skin, lit
  s: '#CB9470', // skin
  S: '#9C6A50', // skin, shaded
  e: '#FFF0C8', // the eyes' glint
  l: '#1B171F', // lash and eye
  d: '#262029', // hair and beard
  G: '#E0B04E', // brass, lit (금박)
  b: '#A87F3E', // brass (놋쇠): the abacus's beam and frame
  B: '#6E5530', // the beads not counted
  x: '#15151F', // behind the beads
  c: '#23242F', // the cables
  C: '#454552', // the cables, lit
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 3, 13, 17]] as const;

/**
 * The blow: the abacus, still upside down, heaved over the head, swung out on end and slammed flat.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: 1,
      y: -9,
      rows: [
        'GGGGGGGGGGGGb...',
        'GxTxxTxxTxxTb...',
        'GnnxBBxBBxnnb...',
        'GBBxnnxBBxnnb...',
        'GBBxBBxnnxBBb...',
        'GxTxxTxxTxxTb...',
        'bbbbbbbbbbbbb...',
        'GnnxxTxnnxBBb...',
        'GxTxBBxxTxBBb...',
        'bbbbbaaasbbbb...',
        '.....asss.......',
        '......ssS.......',
        '......aas.......',
        '.....asssS......',
        '.....asssS......',
        '......ssss......',
        '......ssss......',
        '......ssss......',
        '......ssssS.....',
        '......ssssS.....',
        '......sssss.....',
        '......asssss....',
        '......sssssss...',
        '.......sssssss..',
        '........sssssss.',
        '.........sssssss',
        '..........sssssS',
        '...........sssSS',
        '............sSS.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -10,
      y: 7,
      rows: [
        'bGGbGGGGGG.................',
        'bxnbxBBnxG.................',
        'bTnbTBBnTG.................',
        'bxxbxxxxxG.................',
        'bBxbxBnBxG.................',
        'bBTbTBnBaasa...............',
        'bxxbxxxxassasaaa...........',
        'bxnbxnBBssSssssssaaaaa.....',
        'bTnbTnBBsSSsssssssssaaaaaa.',
        'bxxbxxxxxG.Ssssssssssssssss',
        'bBBbxBnnxG...SSsssssssssssS',
        'bBBbTBnnTG......SSSSSssssSS',
        'bbbbbbbbbb..........SSSSSS.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -11,
      y: 15,
      rows: [
        '........................aaa.',
        '......................aaasss',
        '....................aaassssS',
        '..................aaasssssSS',
        '.................aasssssSSS.',
        '...............aaassssSSS...',
        '..............aassssSSS.....',
        '.............aasssSSS.......',
        '...........aasssSSS.........',
        'GGGGGGGGGGGasssSS...........',
        'GxTxxTxxTxxTssS.............',
        'GnnxBBxBBxnnb...............',
        'GBBxnnxBBxnnb...............',
        'GBBxBBxnnxBBb...............',
        'GxTxxTxxTxxTb...............',
        'bbbbbbbbbbbbb...............',
        'GnnxxTxnnxBBb...............',
        'GxTxBBxxTxBBb...............',
        'bbbbbbbbbbbbb...............',
      ],
    }],
  },
};
