import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 분영마(分影魔), the chapter 9 boss, a fighter of 망각곡 who sends his shadow to take the blows, as a parameter is only a
 * copy of the value, facing left at the hero. A topknot in a steel ring, a plum robe with a verdigris collar, sash and
 * hem, one open hand held out: strike me. On each shoulder sits a steel projector, vents in its side and a lit lens at
 * the end. Behind him stands what they throw: his own outline again, fourteen cells back, in broken lines of verdigris
 * light that fade toward the floor. The harness between the projectors carries 망각곡's strip of eight lights, here
 * 0011 1001, the bits of the character '9'. What must read: the projectors and the thin copy of light behind him.
 */
export const ROWS: readonly string[] = [
  '...........ddd...........nnn............',
  '..........ddddd.........nzzzn...........',
  '...........tTD...........nzn............',
  '.........ddddddd.......nnzznn...........',
  '........dyyyyddddd....nzzzzzzzz.........',
  '.......dyyyyyddddd...nzzzzzzzzzn........',
  '.......dyydddddddd...nzzzzzzzzzn........',
  '.......dsdssdsdddd....z.zz.zzzz.........',
  '.......lllsllllsdd...nnn.nnnnzzn........',
  '.......elssselsSdd....n....n..zn........',
  '.......elssselsSdd....n....n..z.........',
  '..tttttsssssssSSddtttttt.......nnn.nn...',
  '.tTTTTT.sssssSSSdtTTTTTTD.....n.......n.',
  'nDTDTDT..ssssSS..TDTDTDTDnn.nn.n.zzzz..n',
  'mDTDTDT..SSSS....TDTDTDTDm.....n.......n',
  'nDTDTDTvggvvvw...TDTDTDTDnzzz....zzzz..n',
  '.TTTTTDvgvvvwwpq.TTTTTTTD......n......n.',
  '..DDDDDpvvvvwppqq.DDDDDD.zzzzzz.nn.nn...',
  '...PPppttttttttttqzzzzzzzzzzzzzn........',
  '..PPpppTwwnnnwwnTD.............n........',
  '..PPpqpTTTTTTTTTDqzzzzzzzzzzzzz.........',
  '..PPpqppppppppppqq.............n........',
  's.PPppqppppppppqqqzzzzzzzzzzzzzn........',
  'sssPppqvvvvvvvvwww......................',
  '.sSqqqpppppqppppqqNzzzzzzzzzzzzN........',
  '.....PPppppqppppqq.N...........N........',
  '.....Pppppqqppppqqq.zzzzzzzzzzzz........',
  '.....PppppqqppppqqqN............N.......',
  '....PPppppq.ppppqqqzzzzzN.NzzzzzN.......',
  '....PPppppq.ppppqqq.....................',
  '....PPpppqq.PpppqqqzzzzzN.NzzzzzN.......',
  '....PPpppqi.Ppppqqq.....N.N.....N.......',
  '....Pppppqi.Pppppqqqzzzz...zzzzzz.......',
  '....vvvvvwi.vvvvvwwwN...N.NN....NN......',
  '.......iii.....iii...NzN.....NzN........',
  '.......KKK.....KKK......................',
  '......KKKKK...KKKKK.NzzzN...NzzzN.......',
  '......KKKKK...KKKKK.NN.NN...NNN.N.......',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#A8688E', // coat, lit
  p: '#7E4A6B', // coat (자줏빛)
  q: '#55304A', // coat, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온): the lenses and the double's lines
  m: '#D8FFEF', // the lenses' core
  N: '#2E9474', // the double's lines, fading
  z: '#2A6657', // the double's body of light
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  i: '#2A2E42', // trousers
  K: '#16171F', // soles
  y: '#443A4A', // hair, lit
  d: '#241D29', // hair
  s: '#E8C8B4', // skin
  S: '#B58F7C', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#F7DCEB', // the eyes' glint
};

/** The double behind him: its light goes into the blow. */
const CUT = [
  [19, 0, 39, 10],
  [26, 11, 39, 16],
  [25, 17, 39, 17],
  [18, 18, 39, 25],
  [19, 26, 39, 31],
  [20, 32, 39, 33],
  [19, 34, 39, 37],
] as const;

/**
 * The blow: he does not lift a hand. The double goes from his back, and the lens on his near shoulder throws its
 * open palm, in the same broken lines of light.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -10,
      y: -9,
      rows: [
        '...nnn..nnn.....',
        '...nzn..nzn.....',
        '...nzzn.nzn.....',
        '....nzN.nzn..nnn',
        '....NzzNzzN..nzn',
        'nnn..NzzzzN.nzzn',
        'nzzn.N.....Nzzn.',
        'nnzzNzzzzzzzzN..',
        '..nz.........N..',
        '...NzzzzmzzzN...',
        '....N.......N...',
        '.....nzzzzzn....',
        '.....N.....N....',
        '.....NzzzzzN....',
        '.....N.....N....',
        '.....NzzzzN.....',
        '.....N....N.....',
        '.....NzzzN......',
        '.....N...N......',
        '......NzzzN.....',
        '......N...N.....',
        '.......NzzN.....',
        '........N.N.....',
        '........NNN.....',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 4,
      rows: [
        '..nnn...nnn....',
        '..nzn...nzn....',
        '..nzzn..nzn....',
        '...nzN.Nzzn....',
        '...NzzNzzN.....',
        '....N....N.....',
        'nnn.NzzzzzN....',
        'nzzn......n....',
        'nzzzzzzzzzzNN..',
        '.nz....m.....NN',
        '..NNzzzzzzzzzzN',
        '....n........NN',
        '...NzzzzzzNNN..',
        '..nzz.NNNN.....',
        '.nzzzN.........',
        '.nzzn..........',
        '.nnn...........',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 13,
      rows: [
        '...........NNN',
        '..........NzzN',
        '.........N...N',
        '........NzzzN.',
        'nnn....N....N.',
        'nzzn..NzzzzzN.',
        'nzzzNn.....N..',
        '.nzzzzzzzzzN..',
        '..N........N..',
        '...NzzzmzzzN..',
        '..N........N..',
        '..Nzzzzzzzn...',
        '.nzzN......N..',
        'nzzn.NzzNzzN..',
        'nzn..N.N.Nzn..',
        'nnn..NzN..nzn.',
        '....nzn...nzn.',
        '....nzn...nnn.',
        '....nzn.......',
        '....nnn.......',
      ],
    }],
  },
};
