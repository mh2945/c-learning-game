import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 허상수(虛像手), the chapter 2 boss: a 혼돈문 illusionist who plants phantoms (garbage values) in empty vessels,
 * facing left at the hero. A tall scholar's cap with a verdigris band, long black hair down the back, eyes with a
 * violet glint and a pointed beard; a torn ink cloth lined in verdigris flies back. A dull violet robe whose wide sleeves
 * are both empty: only darkness in the near one's mouth, the far one hanging limp. Before the near sleeve floats a
 * phantom hand of violet-grey light, and broken shards drift over it. A verdigris sash with 혼돈문's knot. What must
 * read: the empty sleeve and the drifting shards.
 */
export const ROWS: readonly string[] = [
  '............iiiiiiiiiii.................',
  '....nn.....HHHhhhhhhhhii................',
  '....n......HHHhhhhhhhhii................',
  '............HHhhhhhhhii.................',
  '.ff.........HHhhhhhhhii.................',
  '.f...n......vvggvvvvww..................',
  '....nn......vvvvvvvvww..................',
  '...........HHhhhhhhhiii.................',
  '..........dddddddddddddd................',
  '...f.f....ssdsssssddddddd...............',
  '.f.f.f....lllsssllllsddddd..............',
  '.f.fqf.f..ssssssssssdddddd..............',
  '.fqfqfqf..elsssslessdddddd..............',
  '.fqqqqqf..elsssslessddddddd..hhhhh......',
  '..fqqqf...sssssssssSdddddddhhhvvvhhh....',
  '...fff.....sssssssSSdddddddhvvvwwwvvhh..',
  '............ddssSSSpqqqddddvww.....wvvh.',
  '.............dddppppppqqqdd..........ww.',
  '............Pddppppppppqqqd.............',
  '.........PPPPppppppppppqqqqqq...........',
  '......PPPPPppppppppppppqqqqqqqq.........',
  '....PPPPPppppppppppppppqqqqqqqqq........',
  '...PPPPppppppppqppppppqqqq.qqqqqq.......',
  '...xxxPpppppppqvgggvvvvwww.Qqqqqq.......',
  '..xxxxxppppppqvvnvvvvvwww...Qqqqqq......',
  '..xxxxxpppqqqPpwvwppppqqqQ..Qqqqqq......',
  '...xxxxpqqq.PPpvpwpppppqqqQ.QQqqqq......',
  '....xxqqq..PPPppppppppppqqqQ.xxxxq......',
  '...........PPPppppppppppqqqQ..xxx.......',
  '...........PPpppppppppppqqqqQ...........',
  '..........PPPpppppppppppqqqqQ...........',
  '..........PPPppppppppppppqqqQ...........',
  '..........PPpppppppppppppqqqqQ..........',
  '.........PPPpppppppppppppqqqqQ..........',
  '.........PPPppppppppppppppqqqQQ.........',
  '..........vvvPPpppppppppppqqqQQ.........',
  '...........vvvvwwwqqqqqqqqqQQ...........',
  '............KKKK....KKKKK...............',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#A49FBD', // robe, lit
  p: '#7A7596', // robe (탁한 보라 회색)
  q: '#57526F', // robe, shaded; the phantom hand's fill
  Q: '#3E3A54', // robe, deepest
  x: '#0E0D18', // the darkness inside the empty sleeves
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // verdigris neon (녹청 네온)
  K: '#16171F', // soles and gloves
  d: '#211D2B', // hair and beard
  s: '#EBCDB4', // skin
  S: '#BC957C', // skin, shaded
  l: '#1A1622', // lash and eye
  e: '#E2DCFF', // the eyes' violet glint
  f: '#B9B2E0', // the phantom hand's lines and the shards
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[1, 1, 6, 6], [1, 9, 7, 15], [2, 20, 10, 27]] as const;

/**
 * The blow: the drifting shards gather into the phantom hand, which grows, rises, and rakes down. The sleeve
 * behind it stays empty.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -8,
      y: -8,
      rows: [
        '....f....f...............',
        '....ff...f...............',
        '....ff..ffq..f...........',
        'ff..fff.ffq.fq...........',
        'fff.fff.ffqffq...........',
        '.ffffff.ffqff............',
        '..ffffffffffq............',
        '...ffffqqffq.............',
        '....ffqqqqf..............',
        '....fqqnqqq..............',
        '....fqqqqqq..............',
        '....ffqqqqf..............',
        '.....ffqqf...............',
        '.........................',
        '.........................',
        '.........................',
        '.........xxxx............',
        '........xxxxxx...........',
        '........xxxxxx...........',
        '........Pxxxxpp..........',
        '........PPpppppp.........',
        '........Pppppppp.........',
        '........ppppppppp........',
        '........pppppppppp.......',
        '.........pppppppppP......',
        '..........ppppppppppP....',
        '...........pppppppppppP..',
        '............pppppppppppp.',
        '............ppppppppppppp',
        '..............ppppppppppq',
        '................pppppppqq',
        '..................pppqqq.',
        '...................Pqqq..',
        '...................Ppp...',
        '...................Ppp...',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 10,
      rows: [
        '....fff........................',
        '.fffffff.......................',
        '....qqfff......................',
        '...fffffffff...................',
        '.ffffffffqqff..................',
        'ffqqffffqqqqf.xxPPPPP..........',
        '......fqqnqqqxxxxPpPPPPP.......',
        '....fffqqqqqqxxxxppppppPPP.....',
        '..ffffffqqqqfxxxxpppppppppPPP..',
        '.fffqq.ffqqf.xxxxppppppppppppp.',
        'fqq...fff.....xxppppppppppppppp',
        '......ffq......pqqqpppppppppppq',
        '.....ffq..........qqqqpppppppqq',
        '...fffq...............qqqppqqq.',
        '...fq....................Pqqq..',
        '.........................Ppp...',
        '.........................Ppp...',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 18,
      rows: [
        '........................PPPP..',
        '...................PPPPPPPPpp.',
        '.................PPPPPPPpppppp',
        '......fffff....PPPPPpppppppppq',
        '.....fffqqff..PPPPppppppppppqq',
        '.....ffqqqqf..xxpppppppppqqqq.',
        '...fffqqnqqq.xxxxppppqqqqqqq..',
        '..ffffqqqqqq.xxxxxpqqqqqPpp...',
        '.ffqqffqqqqf.xxxxxqqqq..Ppp...',
        '.ff.ffffqqfff.xxxxqq..........',
        'ff.ffq.ffq.ffq.xx.............',
        'fq.ffq.ffq.ffq................',
        '...ff..ffq.ff.................',
        '...fq..ff..fq.................',
        '...fq..fq..fq.................',
        '...f...fq..f..................',
        '.......f......................',
      ],
    }],
  },
};
