import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 동명객(同名客), the boss of the first chapter of C++ and the first fighter of 만상공방(萬象工房), the works that print whatever a
 * blueprint says: a name collision, two things called the same, and the wrong one answers. He has no name of his own, so he
 * wears yours, and stands as you do: the heroes' wide stance, hair tied back, a scarf flying behind, an open hand where
 * the weapon would be; but nothing on him is painted yet, and the scarf is undyed cotton. Across the chest a split-flap
 * board is set in brass, two rows of two cards, their letters the wrong way round as in a mirror: one card has the upper
 * half of one letter over the lower half of another, and at the bottom left the cards are falling, each nearer, wider and
 * brighter than the one behind. At the belt hangs 만상공방's sign, the owner's plate: brass round an empty slot, and the
 * running lamp beside it. What must read: the name board, caught in the middle of turning to another name.
 */
export const ROWS: readonly string[] = [
  '..............hhhhhh.....j..............',
  '...........hhhHHHHHHjj.jHHjj............',
  '..........hhHhhhhHHHHHMHHHHHj...........',
  '.........hHHhhhhhhHHHHMHHjjHj...........',
  '.........hHhhhhhhHHHHHHjj..jj...........',
  '........hHHhhhhHHHHHHHHj....j...........',
  '........hHHHHHHHHHHHHHHjj...............',
  '........hHsHHHHsHHHsHHHjj...............',
  '.........HssHHsssHssHHjjj...............',
  '..........slllsssslllYmjj...............',
  '..........slessssslesMmjj...............',
  '..........slessssslesmdj......UUUU......',
  '..........sslsssssslsUUU...UUUuuuuUU....',
  '...........UUUUUUUuuuuuuuUUuuuuuuuuuuU..',
  '..........YMMMMMMMMMMMMMMMMmuuuuvvuuuuu.',
  '.........IMFFWWWWFxFWWWWWFFmvvvv..vvuuuu',
  '.......IIiMFWWFWWFxFFFFFWWFmcku......vvu',
  '......CIiiMxFWWWWxxxFWWWWFxMckuuU......v',
  '.....CccciMffwfwwfxfwwffwwfMcckuuuU.....',
  '....CcccckMfwwfwwfxfwwffwwfMcckvuuuu....',
  '...YMcckkKMxxxxxxxxxxxxxxxxMMck.vvuuu...',
  's..YMMkK..MFWWFWWFxFWWFFWWFmcck....vuu..',
  'ss.sMmK...ggggggggxFFWWFWWFmmmd......v..',
  '.sssssS..xxxxxxxxxxxFFWWWWxMiiK.........',
  'ssssssS..wwwwwwwwwxffwwfwwfMiiK.........',
  '..sssS..xxxxxxxxxxxfwwffwwfMiK..........',
  '...sS...WWWWWWWWWWxmmmmmmmmd............',
  '..........KKKKKKKKKKKKKKKKK.............',
  '..........iiYMMMMMMmiiiiiiik............',
  '..........CcMxxxxmLmcccccckkK...........',
  '..........CcMxxxxmLmccccccckkK..........',
  '.........CccmmmmmmmdcccccccckkK.........',
  '........IIiiiikk....kiiiiikkkk..........',
  '........IiiiiK.......iiiiiK.............',
  '.......IIiiiK.........iiiiKK............',
  '.......YMmmmd..........YMmmmd...........',
  '......IIiiiiK..........IIiiiK...........',
  '......KKKKKKK..........KKKKKKK..........',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#75675E', // hair, lit
  H: '#4A3F3B', // hair
  j: '#2E2625', // hair, shaded
  s: '#E3CFB9', // skin
  S: '#B0937B', // skin, shaded
  l: '#1D1615', // lash and eye
  e: '#C6F24E', // the whites of the eyes: the works' lime neon (연둣빛 네온)
  U: '#DCCFB4', // scarf, lit
  u: '#AFA188', // scarf, undyed (물들이지 않은 무명)
  v: '#7B6F5F', // scarf, shaded
  C: '#8C6F59', // coat, lit
  c: '#634B3E', // coat (그을음 갈색)
  k: '#402F2A', // coat, shaded
  I: '#5F554E', // cast iron, lit
  i: '#37302D', // cast iron (무쇠)
  K: '#1B1717', // cast iron, deepest; soles
  Y: '#F8DC8C', // brass, its glint
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  F: '#46382F', // a card's upper half
  f: '#33291F', // a card's lower half
  W: '#FBF1DA', // letters, and a card's edge when it is nearest
  w: '#D2C19C', // letters on a card's lower half, and an edge half way
  g: '#8F7C62', // a card's edge as it starts to fall
  x: '#100C0B', // the dark behind the cards, and the owner's empty slot
  L: '#C6F24E', // the running lamp, lime neon
};

/** The standing arm with the cards that fall over it, the board, and its hinge on the right. */
const CUT = [[0, 15, 9, 26], [10, 14, 27, 26], [28, 18, 28, 26]] as const;

/** What the board hangs on: the coat's breast, and the far arm. */
const UNDER = [{
  x: 11,
  y: 14,
  rows: [
    'kcccccccccccccck',
    'kcccccccccccccck',
    'kcccccccccccccck',
    'kcccccccccccccck',
    'kcccccccccccccck',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
  ],
}, {
  x: 25,
  y: 15,
  rows: [
    'Cck..',
    'cccck.',
    'cCcck.',
    'ccccck',
    'ccccck',
    'ccccck',
    '.cccck',
    '.YMmmd',
    '.iiiiK',
    '.iiiiK',
    '..iiK.',
  ],
}] as const;

/**
 * The blow: the move a hero makes. The open hand goes up, swings out and cuts down, and the board turns over with it,
 * the left cards first, then the right; when the hand is down every card has come to rest on another letter.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: 0,
      y: -5,
      rows: [
        '.....ss....',
        '....ssss...',
        '....ssss...',
        '...ssssS...',
        's..sssS....',
        'ssssssS....',
        '.sssssS....',
        '...YMMm....',
        '...YMMm....',
        '...CccK....',
        '..CccckK...',
        '..CccckK...',
        '..CccckK...',
        '..CcccckK..',
        '..CcccckK..',
        '...CcccckK.',
        '...CccccckK',
        '....Ccciiii',
        '....IIiiiii',
        '.....Iiiiii',
        '......Iiiii',
        '........iiK',
      ],
    }, {
      x: 8,
      y: 14,
      rows: [
        '..YMMMMMMMMMMMMMMMMm.',
        '..MFWWWWWFxFWWWWWFFm.',
        '..ggggggggxFFFFFWWFm.',
        '.xxxxxxxxxxxFWWWWFxM.',
        '.wwwwwwwwwxfwwffwwfM.',
        'xxxxxxxxxxxfwwffwwfM.',
        'WWWWWWWWWWxxxxxxxxxMM',
        'xxxxxxxxxxxFFWWWWFFm.',
        '..MFFFFWWFxwwwwwwwwm.',
        '..MxFWWWFxxxxxxxxxxxM',
        '..MfwwffffxWWWWWWWWW.',
        '..Mffwwwwfxxxxxxxxxx.',
        '..mmmmmmmmmmmmmmmmmd.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: -13,
      y: 9,
      rows: [
        '...sss..................',
        '.sssssss................',
        'ssssssssS...............',
        '.sssssssSYM.............',
        'ssssssssSYMMccC.........',
        '...ssSSSSYMmcccCCC......',
        '.........dmmccccccIIIi..',
        '...........kkcccccIiiiii',
        '.............kkkccIiiiii',
        '................kkKiiiii',
        '...................KKKK.',
      ],
    }, {
      x: 8,
      y: 14,
      rows: [
        '..YMMMMMMMMMMMMMMMMm.',
        '..MFWWWWWFxFFWWWWWFm.',
        '..MFFFFWWFxggggggggm.',
        '..MxFWWWWxxxxxxxxxxxM',
        '..Mffffwwfxwwwwwwwww.',
        '..Mfwwwwwfxxxxxxxxxxx',
        '..MxxxxxxxxWWWWWWWWWW',
        '..MFWWWWFFxxxxxxxxxxx',
        '..MFFFFWWFxFFWWWWFFm.',
        '..MxFWWWFxxwwwwwwwwm.',
        '..MfwwffffxxxxxxxxxxM',
        '..MffwwwwfxWWWWWWWWW.',
        '..mmmmmmmmxxxxxxxxxx.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: -12,
      y: 15,
      rows: [
        '..................Iiiii',
        '...............CIIiiiii',
        '.............CCcIiiiiii',
        '...........CCcccciiiiK.',
        '.........CCcccccckKKK..',
        '.......CCcccccckk......',
        '......YCcccccckk.......',
        '.....YMMcccckk.........',
        '....sYMMMckk...........',
        '...sssYMMm.............',
        '..ssssssm..............',
        '.ssssssS...............',
        '.sssssS................',
        'sssssS.................',
        'ssssS..................',
        'sssS...................',
        'sS.....................',
      ],
    }, {
      x: 8,
      y: 14,
      rows: [
        '..YMMMMMMMMMMMMMMMMm.',
        '..MFWWWWWFxFFWWWWWFm.',
        '..MFFFFWWFxFWWFFWWFm.',
        '..MxFWWWWxxxFWWWWWxM.',
        '..MffffwwfxffwwfwwfM.',
        '..MfwwwwwfxfwwffwwfM.',
        '..MxxxxxxxxxxxxxxxxMM',
        '..MFWWWWFFxFFWWWWFFm.',
        '..MFFFFWWFxFWWFFWWFm.',
        '..MxFWWWFxxxFFFFWWxM.',
        '..MfwwffffxfwwffwwfM.',
        '..MffwwwwfxffwwwwffM.',
        '..mmmmmmmmmmmmmmmmmd.',
      ],
    }],
  },
};
