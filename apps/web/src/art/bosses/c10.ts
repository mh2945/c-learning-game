import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 무주귀(無住鬼), the chapter 10 boss, a fighter of 망각곡 who lives at no address and leads others there, the null pointer,
 * facing left at the hero. A bloodless face in the shade of a deep hemp hood, a torn hemp travelling cloak that ends in
 * tatters with no feet under it, a verdigris robe in its gap. On the chest, where an address should be, a steel plate of
 * dark glass shows one big neon 0. The near hand is open and shows the way. Under the 0 the plate carries 망각곡's strip
 * of eight lights, here 0011 0000, the bits of the character '0', the chapter's last digit. What must read: the 0 on his
 * chest.
 */
export const ROWS: readonly string[] = [
  '.................aaab...................',
  '..............AAAaaaabb.................',
  '.............AAAaaaaaabb................',
  '............AAAaaaaaaabb................',
  '...........AAAAaaaaaaaabb...............',
  '...........AAABBBBBBaaabb...............',
  '..........AAABBBBBBBBaabbb..............',
  '..........AABSSSSSSSBaaabb..............',
  '..........AAlllSSllllBaabb..............',
  '..........AAelssselsSBaabb..............',
  '..........AAelssselsSBaabb..............',
  '..........AAdssssssSSBaabb..............',
  '...........AAdsssssSBaaabb..............',
  '..s........AAAdddddBaaabb...............',
  's.s.....AAAAAAAdddBaaaabb...............',
  'ssss..AAAAtttttttttttTbb................',
  '.sssSAAAAAtxxxxxxxxxxTabbb..............',
  '..sSSAAAAatxxxnnnnxxxTaabbb.............',
  '.....AAAaatxxnxxxxnxxTaabbbb............',
  '......AAaatxxnxxxxnxxTaaabbbb...........',
  '......AAaatxxnxxxxnxxTaaabbbbb..........',
  '.....AAaaatxxnxxxxnxxTaaaabbbbb.........',
  '.....AAaaatxxnxxxxnxxTaaaabbbbbb........',
  '.....AaaaatxxxnnnnxxxTaaaaabbbbbbb......',
  '....AAaaaatxxxxxxxxxxTaaaaabbbbb.bb.....',
  '....Aaa.aatTTTTTTTTTTDaaaaaabbbbb.......',
  '....Aa..aaTTwwnnwwwwTDaaaaaabbbbbbb.....',
  '....a...AaDTTTTTTTTTDDaaaaaabbbbbbbbb...',
  '........Aaaaaaaaaaaaaaaaaaaabbbbbb.bb...',
  '.......AAaaaaaavvaaaaaaaaaaaabbbbbb.....',
  '.......Aaaaaaavvvvaaaaaaaaaaabbbbbbbb...',
  '.......Aaaaaavvvvvwaaaaaaaaaaabbbbbbbbb.',
  '......AAaaaa.vvvvwwaaaaaaaaaaabbbbb..bb.',
  '......Aaa.aa.vvv.vwwaaaa.aaaaabb.bbb....',
  '......Aa..aa..vv.vww.aaa..aaaabb..bb....',
  '......a....a..v...ww..aa...aab.b...b....',
  '...........a..v...w....a....a..b........',
  '...........a................a...........',
];

export const PAL: Readonly<Record<string, string>> = {
  A: '#D2C6AB', // hemp, lit
  a: '#A29579', // hemp (삼베)
  b: '#6F6552', // hemp, shaded
  B: '#3F3A36', // the dark inside the cloak
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  x: '#111A1D', // the plate's dark glass
  d: '#24202B', // beard
  s: '#DDD3C6', // skin, bloodless
  S: '#A3988F', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#D8FFEF', // the eyes' glint
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 13, 5, 17], [4, 18, 9, 27]] as const;

/**
 * The blow: the hand that shows the way is gone. The empty sleeve streams up over the hood, lashes out and cracks
 * down.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: 0,
      y: -9,
      rows: [
        '..................bbbbbbbbbbb',
        '.................AAAAAAAAAAb.',
        '........AAAAAAAAAAAAaaaaaaab.',
        '......AAAAAAAAaaaaaaaaaaabb..',
        '.....AAAaaaaaaaaaaaaabbbbbbb.',
        '.....AAaaaaaaaaabbbbbbb......',
        '....AAaaaaabbbbbbbbbbbbb.....',
        '...AAaaaabbbbbbb.....bbbb....',
        '..AAaaaabb....bb........bb...',
        '.AAAaaabb....................',
        '.AAaaabb.....................',
        'AAaaabb......................',
        '.Aaaaab......................',
        '.Aaaaa.......................',
        '.Aaaaa.......................',
        '.Aaaaa.......................',
        '.Aaaaa.......................',
        '.Aaaaa.......................',
        '.Aaaab.......................',
        '.Aaaab.......................',
        '.Aaaaaa......................',
        '.aaaaaa......................',
        '..aaaaaa.....................',
        '..aaaaaaa....................',
        '...aaaaaa....................',
        '....aaaaaa...................',
        '.....aaaaaa..................',
        '.....aaaaab..................',
        '......aaabb..................',
        '.......abb...................',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 7,
      rows: [
        '.bb......................',
        '.bbbb....................',
        'aabbbbb......A...........',
        '.aaaAAbb.AAAAAAA.........',
        '.baaaaaaAAAAaaaaaAA......',
        'bbbaaaaaaaaaaaaaaaaa.....',
        '...bbaaaaaaaaaaaaaaaa....',
        '...bbbaaaabbbaaaaaaaaa...',
        '...bbbbabbbbbbbbaaaaaaa..',
        '..bbbb.....bbbbbbaaaaaaa.',
        '..bb.......bbbb...aaaaaaa',
        '............bb.....aaaaab',
        '............b.......aaabb',
        '.....................abb.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 16,
      rows: [
        '................AAAAAAAA.',
        '...............AAAaaaaaaa',
        '..............AAAaaaaaaab',
        '............AAAaaaaaaaabb',
        '...........AAAaaaabbbbbb.',
        '...........AAaaaabbbb....',
        '..........AAaaabbbbbb....',
        '.bb......AAaaaabbbbb.....',
        '..bbbb..AAAaaabb.bbb.....',
        'aaAAbbAAAAaaabb.bbbb.....',
        '.aaaaAaaaaaabb..bbb......',
        '..baaaaaaaabb..bbbb......',
        '.bbbbbbbbbbbb....bb......',
        '.....bbbbbb..............',
        '.....bbbbb...............',
        '.....bbb.................',
        '.....b...................',
      ],
    }],
  },
};
