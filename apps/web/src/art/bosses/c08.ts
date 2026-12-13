import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 월장귀(越牆鬼), the chapter 8 boss, a fighter of 망각곡 who leaps the wall past an array's last cell, facing left at the
 * hero. A wild rust mane and beard streaming back, fierce low brows, a sleeveless ink vest with a verdigris collar. He
 * squats wide, one bare arm reaching for the next cell and the other thrown back. Below the knee both legs are machine:
 * a steel cap with a neon light, a coiled spring, a broad steel foot; the springs press flat as he sinks (the rig folds
 * them). The belt carries 망각곡's strip of eight lights, here 0011 1000, the bits of the character '8'. What must read:
 * the spring legs, pressed and ready to leap.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '................r....rr.................',
  '.............r.rrr..rrrR..RR............',
  '...........rrrrrrrrrrrrRRRRR............',
  '..........rrrrrrrrrrrRRRRRRR.RRR........',
  '.........rrrrrrrrrrRRRRRRRRRRRR.........',
  '........rrrrrrrrrrRRRRRRRRRRRq..........',
  '........rrrrrrrrRRRRRRRRRRRRRRRRR.......',
  '........rsrrsssrrRRRRRRRRRRRRRqq........',
  '........lllsslllsSRRRRRRRRRqqq..........',
  '........elsssselsSRtTRRRRRRRRRR.........',
  '........elsssselsSRTDRRRqqRRRRRR........',
  '........ssssssssSSRRRRq...qqRRRR........',
  '........RssssssSRRRRRq.......qqR...S.S..',
  's..s.....RRRRRRRRqRRq.............SSSS..',
  'ss.ss.......ggggvvw..............TSSS...',
  '.ssss...sss.ggvvvvvww..SSSSSSSSSDTSS....',
  '..sstTssssssHHhhhhhhiiSSSSSSSSSSD.......',
  '...StTsssSSsHHhhhhhhhiiSSSS.............',
  '....TDSSS...HHHhhhhhhiii................',
  '.......tTTT..HHhhhhhhhiii.....TTTD......',
  '......ttTTTHH.HHhhhhhhhiii..iTTTTDD.....',
  '......tTnnTDHHhtttttttttttTTiTTnTDD.....',
  '......tTTTTDHHhTTwwnnnwwwTTDiTTTDDD.....',
  '.......TTTTDHhhTTTTTTTTTTDDDiTTTTT......',
  '....tttttTTDHhhhhhhhhiiiiiiiTTTTTDDD....',
  '......DDDDD.hhhhhhhhiiiiiiii..KKKKK.....',
  '....tttttTTD.ihhhhhhiiiiiii.TTTTTDDD....',
  '......DDDDD....iiiii.iiii.....KKKKK.....',
  '....tttttTTD.................TTTTTDDD...',
  '......DDDDD....................KKKKK....',
  '....tttttTTD.................TTTTTDDD...',
  '......DDDDD....................KKKKK....',
  '....tttttTTD..................TTTTTDDD..',
  '......DDDDD.....................KKKKK...',
  '....tttttTTD..................TTTTTDDD..',
  '...tTTTTTTTTD...............TTTTTTTTDD..',
  '..KKKKKKKKKKK..............KKKKKKKKKKK..',
];

export const PAL: Readonly<Record<string, string>> = {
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
  K: '#16171F', // soles; the far coils' shade
  r: '#B0623F', // the mane, lit
  R: '#7F4330', // the mane (녹빛)
  q: '#552C24', // the mane, shaded
  s: '#E0B493', // skin
  S: '#AD7C5E', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFE9C0', // the eyes' glint
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 14, 11, 19]] as const;

/**
 * The blow: the bare arm is flung up as the springs press flat, then rakes over and down with its nails.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -4,
      y: -6,
      rows: [
        '....l..............',
        '....s....l.........',
        '...ssS..sS.........',
        'ls.ssS.ssS.........',
        'ss.sss.ss..........',
        '.sssssssS..........',
        '.sssssss...sl......',
        '..ssssssssssS......',
        '..ssssssssS........',
        '..ssssssSS.........',
        '..sssssSS..........',
        '...sSSSS...........',
        '....ttttt..........',
        '....TTTTT..........',
        '.....sss...........',
        '.....ssss..........',
        '.....ssss..........',
        '.....ssss..........',
        '......ssss.........',
        '......ssss.........',
        '......ssssss.......',
        '......sssssssss....',
        '.......sssssssssss.',
        '........Sssssssssss',
        '..........SsssssssS',
        '............SSsssSS',
        '...............SSS.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -14,
      y: 8,
      rows: [
        '...ls........................',
        '...ssss......................',
        '.....sss.....................',
        '..sss.sss....................',
        'lssssssssss..................',
        '..SSssssssssT................',
        '....sssssssSTsss.............',
        '..ssssssssSSTsssssssss.......',
        '.sssSSsSSSStTsssssssssssssss.',
        'lSS...ssS..tTSSssssssssssssss',
        '......ssS.......SSssssssssssS',
        '.....ssS...........SSSSSsssSS',
        '....ssS.................SSSS.',
        '....lS.......................',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 16,
      rows: [
        '........................sss.',
        '.....................sssssss',
        '...................ssssssssS',
        '................ssssssssssSS',
        '..............sssssssssSSSS.',
        '......sssss.tTssssssSSSS....',
        '...ssssssssstTssSSSSS.......',
        '..sssssssssStTSSS...........',
        '.ssSssssssSS.t..............',
        'ssSssssSSSS.................',
        'lS.ss.ssSsss................',
        '...sS.ssS.ss................',
        '..ss..ss..ss................',
        '..sS..ss..ss................',
        '..l...sS...l................',
        '......sS....................',
        '......l.....................',
      ],
    }],
  },
};
