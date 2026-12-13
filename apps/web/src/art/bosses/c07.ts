import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 환면객(換面客), the chapter 7 boss and the first fighter of 망각곡: he slips a value another face while no one looks, the
 * unseen conversion, facing left at the hero. A person in a wide verdigris robe with porcelain-pale hems, long black hair
 * down the back. Where the face should be a screen is fitted in a steel frame, lit and blank but for two neon eyes; a
 * hinge at the ear holds it. The near hand holds up a spare mask, its eyes shut. The steel belt carries 망각곡's strip of
 * eight lights, here 0011 0111, the bits of the character '7'. What must read: the blank screen for a face.
 */
export const ROWS: readonly string[] = [
  '..............ddddddd...................',
  '............ddyyyyyddd..................',
  '...........dyyyyyyddddd.................',
  '..........tyyyydddddddddd...............',
  '.........ttttttttttttddddd..............',
  '.........tuuuuuuuuucTDddddd.............',
  '.........tuuuuuuuuucTDddddd.............',
  '.........tuexuuexuucTDttdddd............',
  '.........tuexuuexuucTDtTdydd............',
  '.ttttt...tuxxuuxxuccTDTDdydd............',
  'toooooT..tuuuuuuuuccTDdddyddd...........',
  'toooomT..tuuuuuuuuccTDddddydd...........',
  'txxoxxT...tuuuuuuccTDdddddydd...........',
  'toooomD...TtuuuuccTTDdddddyddd..........',
  'tooommD....TTTTTTTTD.ddddddydd..........',
  'TooommD........SSSSS.dddddddydd.........',
  '.ToomsD......gggoSSSmvwwd..dddd.........',
  '..TTssS...ggggvvooSommvvww..ddd.........',
  '....ssSS.gggvvvvvooomvvvwww.dd..........',
  '.....sSSggvvvvvvvvoomvvvwwwww...........',
  '.....oggvvvvvvvvvvoomvvvwwwvvww.........',
  '.....oggvvvvvvvvvvvomvvvwwvvvvvww.......',
  '.....oggvvvwvvvvvvvomvvvwwvvvvvvvwss....',
  '.....oggvvwTttttttttttTTDD.vvvvvvwms....',
  '.....oggvvwTTwwnnwnnnTTTDD..vvvvvwm.....',
  '.....ogvvvwTTTTTTTTTTTTDDD..wvvvvwm.....',
  '.....ogvvwwgvvvvvwgvvvvvww..wvvvvwm.....',
  '.....mgvvwwgvvvvvwgvvvvvwww.wwvvvwm.....',
  '.....mvvvwggvvvvvwggvvvvwww.wwvvvwm.....',
  '.....mwwwwggvvvvw..gvvvvwww..wwvvwm.....',
  '..........gvvvvvwhhgvvvvvwww.wwwwwm.....',
  '.........ggvvvvvwhhggvvvvwww............',
  '.........ggvvvvvwhhhgvvvvwwww...........',
  '.........ggvvvvwhhh.gvvvvvwww...........',
  '.........mmmmmmmhh..mmmmmmmmm...........',
  '...............hhi..iii.................',
  '.............KKKK...KKKK................',
  '............KKKKK...KKKKK...............',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // soles
  y: '#4B4557', // hair, lit
  d: '#2A2533', // hair
  u: '#DDF0E8', // the screen, lit
  c: '#B3D3C7', // the screen
  e: '#41E0A8', // the two lit eyes on the screen (녹청 네온)
  o: '#F2EAD9', // porcelain, lit
  m: '#D3C5AE', // porcelain
  x: '#1C2A2C', // the dark round the eyes, and the spare mask's shut ones
  s: '#E3BD9C', // skin
  S: '#A97F63', // skin, shaded
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[0, 9, 8, 18], [5, 19, 9, 29]] as const;

/**
 * The blow: the spare mask goes up with its eyes shut, opens them as it comes over, and is slammed on.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: 0,
      y: -8,
      rows: [
        '.ttttt.........',
        'toooooT........',
        'toooomT........',
        'txxoxxT........',
        'toooomD........',
        'tooommD........',
        'TooommD........',
        '.Tosss.........',
        '..TssS.........',
        '...sss.........',
        '...sss.........',
        '...sss.........',
        '...sss.........',
        '..gsssvo.......',
        '.gosSSom.......',
        '.ommmmmv.......',
        '.mvvvvvv.......',
        '.vvvvvvvv......',
        '.vvvvvvvv......',
        '..vvvvvvv......',
        '..vvvvvvv......',
        '..vvvvvvvv.....',
        '...vvvvvvvv....',
        '...vvvvvvvvv...',
        '....vvvvvvvv...',
        '.....vvvvvvvv..',
        '.....vvvvvvvvv.',
        '......vvvvvvvvv',
        '.......vvvvvvvw',
        '........vvvvwww',
        '.........vvwww.',
        '..........www..',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -13,
      y: 8,
      rows: [
        '.tttttt.....................',
        'tooooomT....................',
        'toooooom....................',
        'txxooxxD....................',
        'tnxoonxD....o...............',
        'tnxoonxsss.gomgg............',
        'txxooxxssssssmvvgg..........',
        'toooommSSssssvvvvvgg........',
        'toxxxmmD..SSSvvvvvvvggg.....',
        '.ToommD...vomvvvvvvvvvgggg..',
        '..TTDD....omvvvvvvvvvvvvvvv.',
        '..........omwvvvvvvvvvvvvvvv',
        '..............wwvvvvvvvvvvvw',
        '.................wwwvvvvvwww',
        '....................wwwvwww.',
        '.......................www..',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -12,
      y: 17,
      rows: [
        '......................ggg..',
        '....................ggggvv.',
        '.................ggggggvvvv',
        '..............ggggggvvvvvvw',
        '.tttttt....omgggggvvvvvvwww',
        'tooooomT...omggvvvvvvvwwww.',
        'toooooom...oomvvvvvvwwwww..',
        'txxooxxD...sssvvvvwwww.....',
        'tnxoonxsssssssvvwwww.......',
        'tnxoonxsssssSSmwww.........',
        'txxooxxSSSS.vomww..........',
        'toooommD.....o.............',
        'toxxxmmD...................',
        '.ToommD....................',
        '..TTDD.....................',
      ],
    }],
  },
};
