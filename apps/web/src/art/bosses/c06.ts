import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 윤회마군(輪廻魔君), the chapter 6 boss and master of 혼돈문, the ring of a loop that never ends, facing left at the
 * hero. Behind his head stands the sect's mark, the broken ring: a great brass wheel with verdigris neon studs, cut on
 * the hero's side, so it turns and turns and never closes. A steel crown of three points, pale verdigris eyes, a long
 * grey beard; the widest shoulders of the six, in steel; his hands meet hidden in his sleeves. A verdigris sash with
 * 혼돈문's knot. A great ink cape falls behind him to the floor, its verdigris lining lit in a broken line. What must
 * read: the broken ring behind him.
 */
export const ROWS: readonly string[] = [
  '.................GGGGG..................',
  '..............GGGGGGGGGGG...............',
  '............GGGnnGGGGGGnnbb.............',
  '...........GtGGtn.T....nnbbb............',
  '..........GGtt.tT.TT.....bbbb...........',
  '.........GGGttTnTTTD......bbbb..........',
  '........GGGGTTTTTTDD.......bbbb.........',
  '........Gnnjjjjjjjjjjj......bnn.........',
  '.......GGnnjdjsssjjjjjj......nnb........',
  '.......GGG.lllssslllSjj......bbb........',
  '.......GG..elssssleSSjj.......bb........',
  '...........elssssleSSjj.......bBB.......',
  '...........ssssssssSSdd.......BBB.......',
  '...........sssyyyyySSd........BBB.......',
  '...........ssyyydddddd..iiiiiiBBB.......',
  '.....tttTT..yyyyddddd.ittTTTTiiii.......',
  '...ttttTTTTHdyyydddddittTTTTTDDiiii.....',
  '..tttTTTTTTHhdyyddddhiTTTTTTTDDDiiii....',
  '..tTTTTTTDDhhdyydddhhhTTTTTTDDDDiiiiw...',
  '...TTTTDDDHHhhdyddihhhiTTDDDDDDiiiivw...',
  '....DDDDDHHhhhhddhiihhiiDDDDDDiiiiivvw..',
  '.......HHHHhhhhhhhihhhiiiiiiiiiiiiivvw..',
  '.......HHhhhhhhiihhhhhiiiiiiiiiiiiinvw..',
  '.......HHhhhhhhhhhhhhhiiiiiiiiiiiiinvw..',
  '.......vvvvvggggvvvvvvwwwiiiiiiiiiivvw..',
  '.......vvvvnvvvvvvvvvvwwwiiiiiiiiiiivw..',
  '.......HHHwvwhhhhhhhhhiiiiiiiiiiiiivvw..',
  '.......HHHvhwhhhhhhhhhhiiiiiiiiiiiinvw..',
  '......HHHHhhhhhhhhhhhhhiiiiiiiiiiiinvw..',
  '......HHHhhhhhhhhhhhhhhiiiiiiiiiiiivvw..',
  '......HHHhhhhhhhhhhhhhhiiiiiiiiiiiivvw..',
  '......HHHhhhhhhhhhhhhhhiiiiiiiiiiiivvw..',
  '.....HHHhhhhhhhhhhhhhhhhiiiiiiiiiivvww..',
  '.....HHHhhhhhhhhhhhhhhhhiiiiiiiiiivvw...',
  '.....HHHhhhhhhhhhhhhhhhhiiiiiiiiivvww...',
  '....HHHhhhhhhhhhhhhhhhhhiiiiiiiiivvw....',
  '....HHHiiiiiiiiiiiiiiiiiiiiiiii.ivww....',
  '.....KKKKKK.......KKKKKK..iiii...ww.....',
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
  G: '#E0B04E', // the ring, lit (금박)
  b: '#A87F3E', // the ring (놋쇠)
  B: '#6E5530', // the ring, shaded
  s: '#DFBFA2', // skin
  S: '#AC8769', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#B8F5DC', // the eyes (엷은 녹청빛)
  d: '#4A4652', // beard
  y: '#77727F', // beard, lit
  j: '#34303C', // hair
};

/**
 * His blow: the hand he keeps in his sleeve comes out, a black gauntlet with three steel claws, one for each mark it
 * leaves. Up over the shoulder, out at the hero, then down.
 */
export const BLOW: Blow = {
  windup: { cut: [], draw: [{
      x: -4,
      y: -8,
      rows: [
        't...t...t.....',
        'tt..tt..tt....',
        '.tT..tT..tT...',
        '.tT..tT..tT...',
        '..tT.tT..tT...',
        '..KKKtKKKtKK..',
        '...KKKKKKKKK..',
        '...KKDKKDKKK..',
        '....KKKKKKKK..',
        '.....tTTTTD...',
        '.....tTTTDD...',
        '...gvvvvvvvvw.',
        '..HvwwwwwwwwvH',
        '..HHvvwwwwvvhi',
        '..HHhhhhhhhhii',
        '...HHhhhhhhhii',
        '...HHhhhhhhhii',
        '....HHhhhhhhii',
        '....HHhhhhhhhi',
        '.....HHhhhhhii',
        '.....HHhhhhhii',
        '......HHhhhhii',
        '......HHhhhhhi',
      ],
    }] },
  swing: { cut: [], draw: [{
      x: -14,
      y: 9,
      rows: [
        '....tt.....................',
        '..tttTTKK..................',
        'ttt..TTKKKK..gv............',
        't......KKKKtTvwHHHh........',
        '...tttTKKDKTTvwHHhhhhhh....',
        '.ttt.TTKKKKTTvwwHhhhhhhhhh.',
        'tt.....KKDKTTvwwhhhhhhhhhhh',
        't..tttTTKKKTDvwwhhhhhhhhhhh',
        '.ttt..TTKK.DDvwwhhhhhhhhhhh',
        'tt...........vwwhhhhhhhhhii',
        't............vwhhhhhhhhiii.',
        '..............whhhhhhiii...',
        '................hiiiii.....',
      ],
    }, {
      x: 3,
      y: 12,
      rows: [
        '...tttTT..',
        '.ttttTTTT.',
        'tttTTTTTTT',
        'tTTTTTTDDD',
        '.TTTTDDDD.',
        '..DDDDD...',
      ],
    }] },
  strike: { cut: [], draw: [{
      x: -12,
      y: 15,
      rows: [
        '..............HHHHhhh...',
        '............HHHHhhhhhhh.',
        '..........gHHHhhhhhhhhhh',
        '.........gvHHhhhhhhhhhhh',
        '........tgvwhhhhhhhhhhhi',
        '.......ttTvwwhhhhhhhhhii',
        '.....KKtTTTvwwhhhhhhhii.',
        '....KKKKTTDDvwwhhhhhii..',
        '...KKDKKKTDD.vwwhhiii...',
        '..tTKKKDKKD...vwwiii....',
        '.tTT.KKKKKK....vwi......',
        '.tT..tTKKDK.............',
        'tT...tT.KKK.............',
        'tT...tT..tT.............',
        't....tT..tT.............',
        '.....t..tT..............',
        '........t...............',
      ],
    }, {
      x: 2,
      y: 13,
      rows: [
        '....tttTT..',
        '..ttttTTTT.',
        '.tttTTTTTTT',
        '.tTTTTTTDDD',
        '..TTTTDDDD.',
        '...DDDDD...',
      ],
    }] },
};
