import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 봉합사(縫合師), the chapter 15 boss, a fighter of 망각곡 who sews the wrong parts together, the copy of a struct mended in place
 * of the original, facing left at the hero. A tailor in a pincushion cap with a steel loupe over one eye. No two of his
 * parts match: a coat of leather, cream, ink and verdigris patches joined by wide pale stitches, a thin steel leg beside a
 * heavy boot, and a machine arm far too big for him on the far shoulder. The near hand is steel, and its five fingers are
 * long needles. Only cloth and machines are sewn, and no thread hangs. The belt carries 망각곡's strip of eight lights, here
 * 0011 0101, the bits of the character '5', the chapter's last digit. What must read: the mismatched parts and the needles.
 */
export const ROWS: readonly string[] = [
  '..............n..o......................',
  '..............t..t...o..................',
  '...........o..t..t..t...................',
  '............t.t..T.t....................',
  '.............PPPPPpp....................',
  '..t........PPPPppppppq..................',
  '..t.......PPPppppppppqq.................',
  '...t......oKoKoKoKoKoKq.................',
  '...t.......ssssssssSddq.................',
  '....t......lllsstTTtSdd.................',
  't...t......elsstKKKTTTd.................',
  '.t...t.....elsstKeKTSdd.................',
  '..t..tT....sssstKKKTSd.....tttTTT.......',
  '...t..T....sssssTTTSSdO..tttTTTTTTD.....',
  '....t.TT...PssssSSSSOOOOtttTTTTTTTTD....',
  '.....tTnT.PPppppppoOOOOOOtTTTTTTTTDD....',
  '......TTTTPPpppppqKOOOOOOoKKKKKKTTDD....',
  '......nTTTPppppppqoOOOOOOKTTTTTTTTDD....',
  'tttttTTTTTPpppppqqKOOOOOOoTTTTTTTDDD....',
  '......nTTTppqqoKoKoKoKoKoKDDDDDDDDD.....',
  '.....tTTTTpqqhhhhioPpppppo..tTTTD.......',
  '....t..TnT.hhhhhhiKPppppqK.ggvvvvw......',
  '...t...TT..hhhhhhioPppppqoggvvvvvww.....',
  '..t....T...hhhhhhiKPpppqqKgvvvvvvww.....',
  '.t....tT...ttttttttttTTTD.gvvvvvvwww....',
  't.....t....TTwwnnwnwnTTDD.gvvvvvvwww....',
  '.....t.....TTTTTTTTTTTDDD.gvvvvvvwww....',
  '..........PPpppppqoggvvvw.wwwwwwwwww....',
  '..........PPppppqqKgvvvvwwtT.tTT.TD.....',
  '.........PPppppqqqogvvvvwwtT.tTT.TDD....',
  '.........PPpppq.qqKgvvvwwwT..tTD.TD.....',
  '.........PppqqD..qovvwwwwiD..TD..DD.....',
  '.........oKoKtD..KoKoKohii..............',
  '............tTTD....hhhiii..............',
  '............TTDD....qqqqqq..............',
  '.............TD.....KKKKKK..............',
  '...........ttTTTD..KKKKKKK..............',
  '..........KKKKKKK.KKKKKKKK..............',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#B07C55', // leather, lit
  p: '#80563C', // leather (가죽)
  q: '#523629', // leather, shaded
  o: '#EADFC6', // the stitches, and cream cloth, lit
  O: '#BBAA8A', // cream cloth
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#1A171D', // seams, vents and soles
  s: '#DDBFA6', // skin
  S: '#A5836E', // skin, shaded
  d: '#2B2327', // hair
  l: '#1B171F', // lash and eye
  e: '#FFE9C8', // the eyes' glint
};

/** The needle hand, cleared for the one that strikes. */
const CUT = [[0, 5, 9, 27]] as const;

/**
 * The blow: the needle hand is thrown up, then rakes over and down, all five needles together.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -6,
      y: -5,
      rows: [
        '.....t...t..........',
        '.....t...t...t......',
        't....t...t..t.......',
        '.t...t...t..t.......',
        '..t...t.t..t...t....',
        '...t..t.t..t..t.....',
        '...t..t.t.t..t......',
        '....tTnTnTt.t.......',
        '.....nTTTn.t........',
        '....TTTTTTD.........',
        '.....TTTDD..........',
        '.....TDDDD..........',
        '.....TTTTT..........',
        '.....ooooo..........',
        '.....Ppppp..........',
        '......pppp..........',
        '......pppp..........',
        '......ppppp.........',
        '......pppppp........',
        '.......pppppppP.....',
        '.......pppppppppP...',
        '........ppppppppppP.',
        '.........ppppppppppp',
        '...........ppppppppq',
        '..............ppppqq',
        '................pqq.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 4,
      rows: [
        '.....t......................',
        '......t.....................',
        '......t.....................',
        '.......t....................',
        '.t.....t....................',
        '..tt....t...................',
        '....t...t...................',
        '.....t...t..................',
        '......ttTnTTT...............',
        '........nTTTToP.............',
        'tttttttTnTTTTDPpPP..........',
        '........nTTDDopppppPPPP.....',
        '......ttTDDDDoppppppppPPPPP.',
        '....tt..t...Toqppppppppppppp',
        '..tt....t.......qppppppppppq',
        '.t.....t..........pqqqppppqq',
        '.......t..............qqqqq.',
        '......t.....................',
        '......t.....................',
        '.....t......................',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 16,
      rows: [
        '........................PPP.',
        '.....................PPPPppp',
        '...................PPPPppppq',
        '.................PPPppppppqq',
        '...............PPPpppppqqqq.',
        '.........TTTTToPpppppqqqq...',
        'tttttttttnTTTTopppqqqq......',
        '........TTTTTTDpqqq.........',
        '........tnTTDDTq............',
        '......tt.TnnDD..............',
        '...ttt...t.t.t..............',
        '.tt.....t.t..t..............',
        '.......t..t..t..............',
        '......t..t...t..............',
        '.....t...t...t..............',
        '....t...t....t..............',
        '........t...................',
      ],
    }],
  },
};
