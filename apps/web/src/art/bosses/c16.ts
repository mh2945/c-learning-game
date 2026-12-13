import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 쌍혼자(雙魂者), the chapter 16 boss, a fighter of 망각곡 in whom two souls share one memory chip, the union read through the
 * wrong member, facing left at the hero. A broken line of neon splits him from crown to hem. The near half is a person:
 * half a face, long black hair, a pale robe with a wide sleeve, an open hand. The far half is a machine: half a screen with
 * one lit eye, a steel fin, a black coat, a plated arm and a steel leg. The belt across both carries 망각곡's strip of eight
 * lights, here 0011 0110, the bits of the character '6', the chapter's last digit. What must read: the split down the
 * middle, half a person and half a screen.
 */
export const ROWS: readonly string[] = [
  '.......................T................',
  '......................tT................',
  '.............dddd....tTD................',
  '...........dddyddnttttTD................',
  '..........ddyyyddntTTTTTD...............',
  '..........dyyyddd.tTTTTTD...............',
  '..........dydsdssnKKKKKTD...............',
  '..........dslllssnnnnKKTD...............',
  '..........dselsss.KnnKKTD...............',
  '..........dselsssnKnnKKTD.......T.......',
  '.........ddssssssnKKKKKTD.....tTD.......',
  '.........dd.sssss.KKKKTD....ttTTD.......',
  '.........dd..ssssnTTTTD...tttTTTD.......',
  '.........dd...SSSnTTT....ttTTTTDD.......',
  '.........dddAAaSSnTTXXXXttTTTTTDD.......',
  '........AAddAAAaS.xXXXXXtTTTTTTDD.......',
  '.......AAAAdAAAAanxXXXXXtTTTTTDD........',
  '.....AAAAAAdAAAAanxXXXXXXTTTTDDD........',
  '.s..AAAAAaadAAAAa.xXXXXXXXZtTTD.........',
  '.ss.AAAAAaAAAAAAanxXXXXXXXZtTTD.........',
  '.sssaAAAAaAAAAAAanxXXXXXXZZDDDD.........',
  '..sSaAAAAaAAAAAAa.xXXXXXXZttTTTD........',
  '....aAAAAaAAAAAAanxXXXXXXZtTTTTD........',
  '....aAAAAatttttttttttttTTDtTTTTDD.......',
  '....aAAAaaTTTwwnnwnnwTTTDD.tTTTTD.......',
  '....aAAAabTTTTTTTTTTTTTDDD.tTTTTD.......',
  '....bAAAabAAAAAAanxXXXXXXXZ.DDDDD.......',
  '....baaabAAAAAAAa.xXXXXXXXZtTtTtT.......',
  '....bbbbAAAAaAAAanxXXXXXXXZt.tT.T.......',
  '........AAAAaAAAanxXXXX.XXtT.tT.TD......',
  '.......AAAAAaAAAa.xXXX..XXtZZtD..D......',
  '.......AAAAaaAAAanxXXX...XXXZt...D......',
  '......AAAAAaAAAAanxXX.tT..XXZZ..........',
  '......AAAAAaAAAAa.xXX.tTD..XXZ..........',
  '.....AAAAAaaAAAAanxX..tTD...XZZ.........',
  '.....aaaaaaaaaaaan....tTD....ZZ.........',
  '.........kkkkk.......tTTTD..............',
  '........kkkkkk......tTTTTTD.............',
];

export const PAL: Readonly<Record<string, string>> = {
  A: '#F0E9DC', // the pale robe, lit
  a: '#C8BDAC', // the pale robe (소색)
  b: '#8F8475', // the pale robe, shaded
  x: '#4A4558', // the black coat, lit
  X: '#2E2A38', // the black coat
  Z: '#1D1A25', // the black coat, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온): the split, and the eye on the screen
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#101A1E', // the dark screen
  k: '#16171F', // soles
  y: '#443A4A', // hair, lit
  d: '#241D29', // hair
  s: '#EBCDB5', // skin
  S: '#B48D77', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFF2DC', // the living eye's glint
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 17, 8, 27], [9, 19, 9, 26], [0, 28, 7, 28]] as const;

/**
 * The blow: the living hand goes up, and the machine's hand comes down out of the same sleeve.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -1,
      y: -4,
      rows: [
        '...s............',
        '...ss.s.........',
        '...ssss.........',
        'ss.sssS.........',
        'sssssssss.......',
        '.ssssssS........',
        '..sssss.........',
        '..sssSS.........',
        '...SSS..........',
        '.bbbbbbb........',
        '.aaaaaaa........',
        '.AAAAAAA........',
        '.AAAAAAA........',
        '.AAAAAAAA.......',
        '..AAAAAAA.......',
        '..AAAAAAA.......',
        '..AAAAAAA.......',
        '...AAAAAAA......',
        '...AAAAAAAA.....',
        '...AAAAAAAAAA...',
        '...AAAAAAAAAAAA.',
        '....AAAAAAAAAAA.',
        '.....aAAAAAAAAAa',
        '........AAAAAaa.',
        '..........AAaaa.',
        '............a...',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 8,
      rows: [
        '..TTT........................',
        '..DTTTT......................',
        '....TTTT.....................',
        '.....TTKtt...................',
        '.tttttttttTT.................',
        'TTTTTKtTTTTTxxxXAnA..........',
        '.DDDDtTTTTTDXXXXXAAAAA.......',
        '.....TTTTTDDXXXXZAAAAAAAAA...',
        '....tTKDDDDDXXXZZAAAAAAAAAAA.',
        '...tTTDDDDXZZZZZnAAAAAAAAAAA.',
        '.ttTTD.........AnAAAAAAAAAAAa',
        '.TDD...........naaaAAAAAAAaa.',
        '...................aaaaaaaaa.',
        '.........................a...',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 15,
      rows: [
        '........................A...',
        '.....................AAAAAA.',
        '.................nAAAAAAAAA.',
        '.................nAAAAAAAAAa',
        '.............xxxxXnAAAAAAaa.',
        '...........xxxxxXXXAAAAaaaa.',
        '.......tttxxXXXXXXZAAaaaa...',
        '.....tttttTTXXXXXZZnaa......',
        '...ttttTTTTTXXZZZZana.......',
        '..tTTKTTTTTDZZZZ............',
        'ttTTDTTTTTDD................',
        'TDD..TTDDDDD................',
        '....ttKDDKT.................',
        '....tTD.TTD.................',
        '...tTD..tTD.................',
        '...TTD..TT..................',
        '..tTD...TD..................',
        '..TD....T...................',
      ],
    }],
  },
};
