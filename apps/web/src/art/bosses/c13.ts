import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 범람마(氾濫魔), the chapter 13 boss, a fighter of 망각곡 who pours more than the bowl holds, the buffer overflow, facing
 * left at the hero. A broad, heavy man with a long drooping moustache in a verdigris coat. On his back a steel coolant
 * tank stands higher than his head, full over its rim; an open steel channel runs from it over his near shoulder and
 * spills into the celadon bowl in his hand, which runs over to the floor. The belt carries 망각곡's strip of eight lights,
 * here 0011 0011, the bits of the character '3', the chapter's last digit. What must read: the tank and the water running
 * over.
 */
export const ROWS: readonly string[] = [
  '......................uuuuUUUUUUc.......',
  '.....................uttttTTTTTTDU......',
  '............dddddd..ttttTTTTTTTTTDU.....',
  '...........dyyydddd.tTTTTTTTTTTTDDU.....',
  '..........ddyyddddddDDDDDDDDDDDDDDU.....',
  '..........dssdsddddddtTTTTTTTTTTDDc.....',
  '..........lllsllllSddtTTTTTnTTTTDD......',
  '..........elssselsSddtTTTTKKKTTTDDU.....',
  '..........elssselsSTdtTTTTKUKTTTDD......',
  '.........ssssssssSSTdtTTTTKUKTTTDD......',
  '.........sssddddsSSSStTTTTKUKTTTDDc.....',
  '.........sdddssdddSSStTTTTKUKTTTDD......',
  '.........ddsssssSddSStTTTTKUKTTTDD......',
  '.........d.sssssSSuuUUTTTTKUKTTTDD......',
  '.........d..SSuuuuttTTvvvwKKKTTTDD......',
  '..........uuuuttttTTTDvvvvwwTTTTDD......',
  '......uuuuttttTTTTDDDvvvvvwwwDDDDD......',
  '...uuuttttTTTTDDDDvvvvvvvvwwwwTTDD......',
  '..uuUTTTTTDDuDvgvvwvvvvvvvwwwwTTDD......',
  '..uUUDDuDDgvUvggvvvwvvvvvvwwwwTTDD......',
  '..uUu..U.ggvcggvvvvwvvvvvvvwwwTTDD......',
  '..uUc....ggvggvvvvwvvvvvvvvwwwTTDD......',
  '..uuUU...ggggvvvvwvvvvvvvvvwwwTTDD......',
  'uuuuuuUU.gggvvvvwvvvvvvvvvvwwwTTDD......',
  'uggggggU.gggvvvvwttttttttTTTDDDDDD......',
  'U.gvvvw.ggggvvvwTwwnnwwnnTDDDDDDD.......',
  'u..vvwsgggvvvvwTTTTTTTTTTTDDD...........',
  'U...ssssgvvvwwhhhhhhhhhhhhiii...........',
  'uU....SSwwwwhhhhhhhhhhhhhhhiii..........',
  'uU.....u...HHhhhhhhhhhhhhhhiii..........',
  'U......U...HHhhhhhhi.hhhhhhiii..........',
  '.u....uU...HHhhhhhi..hhhhhhiii..........',
  'uU....U....HHhhhhhi...hhhhhiii..........',
  'U......u...HHhhhhhi...hhhhhiii..........',
  '.u.....U....vvvvvw....vvvvvww...........',
  'uUu...Uc....hhhhhi....hhhhiii...........',
  'uuUu.UUcc..KKKKKKK...KKKKKKKK...........',
  'UUUUUUccccKKKKKKKK..KKKKKKKKK...........',
];

export const PAL: Readonly<Record<string, string>> = {
  u: '#D3ECEA', // water, lit
  U: '#8FBFC2', // water (냉각수)
  c: '#5A8A93', // water, shaded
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
  K: '#16171F', // soles
  y: '#443A4A', // hair, lit
  d: '#241D29', // hair and moustache
  s: '#D9A884', // skin
  S: '#A27355', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#E8F6F4', // the eyes' glint
};

/** The hand with the bowl, the stream that fills it and the pool (the water goes into the blow), and the sleeve. */
const CUT = [
  [0, 16, 8, 37], [9, 37, 9, 37],
  [9, 19, 19, 20], [9, 21, 18, 21], [9, 22, 17, 22], [9, 23, 16, 24], [9, 25, 15, 25], [9, 26, 14, 26], [9, 27, 13, 27], [9, 28, 11, 28],
] as const;

/** The coat, the belt and the trousers that the sleeve hung over. */
const UNDER = [{
  x: 10,
  y: 19,
  rows: [
    'gvvvvvvvvv',
    'gvvvvvvvvv',
    'gvvvvvvvv.',
    'gvvvvvvv..',
    'gvvvvvv...',
    'ttttttt...',
    'TTTTTT....',
    'TTTTT.....',
    '.HHh......',
    '.H........',
  ],
}] as const;

/**
 * The blow: the bowl goes up, and far more comes out of it than a bowl can hold.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: -5,
      y: -9,
      rows: [
        '.....UUUUUU...........',
        '....UUuuuuuUU.........',
        '...UUuuuuuUUUU........',
        '..UUuuuuuUUUUUU.......',
        '.UuuuuuUUUUUUUUU......',
        '.UuuuuuUUUUUUUcc......',
        '.UuuuuuUUUUUUUcc......',
        '.UuuuuUUUUUUUUcc......',
        '.UuuuuUUUUUUUccc......',
        '.UUUUUUUUUUUUcc.......',
        'UUUggggggggggccc......',
        'UUU.gggvvvvw.Ucc......',
        'UU...gvvvww....Uc.....',
        'U.....vvww............',
        '.......sss............',
        '.......sss............',
        '.......sssg...........',
        '.......sSSvv..........',
        '.......gvvvv..........',
        '.......vvvvv..........',
        '.......vvvvvv.........',
        '........vvvvv.........',
        '........vvvvv.........',
        '........vvvvvv........',
        '........vvvvvvvg......',
        '.........vvvvvvvv.....',
        '.........vvvvvvvvvv...',
        '..........vvvvvvvvvvv.',
        '...........vvvvvvvvvv.',
        '.............vvvvvvvvw',
        '..............vvvvvww.',
        '................vvwww.',
        '..................w...',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: -14,
      y: 3,
      rows: [
        '...uuuuuu......................',
        '..uuuuuuuu.....................',
        'uuuuuuuuuuu....................',
        '...UUuuuuuu....................',
        '...UUUuuuuuu...................',
        '..UUUUUuuugu...................',
        '..UUUUUuuugw...................',
        '.UUUUUUUuugvw..................',
        '....UUUUUUgvww.................',
        '....UUUUUUgvvwsss..............',
        '...UUUUUUUgvvvssssgg...........',
        '...UUcccccggvvssssvvv..........',
        '..UUccccccggg.SsSSvvvvv........',
        '..Ucccccccgg....vvvvvvvgg......',
        '.......cccgc.....vvvvvvvvvgg...',
        '.......ccccc......vvvvvvvvvvvv.',
        '........cc.........vvvvvvvvvvv.',
        '.....................vvvvvvvvvw',
        '......................wwvvvvww.',
        '.........................wvwww.',
        '...........................w...',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: UNDER,
    draw: [{
      x: -13,
      y: 17,
      rows: [
        '......uuuu................g...',
        '....uuuuuuuuvvww....gggggggvv.',
        '..uuuuuuuuugvvvww.ggggvvvvvvv.',
        '..uuuuuuuugggvvvvwsvvvvvvvvvvw',
        '.uuuuuuuuggggggggggvvvvvvvvww.',
        '.uuuUUUUUUUUUU.sSSSvwwwwwwwww.',
        'uuuUUUUUUUUUUUU...vwww....w...',
        'uUUUUUUUUUUUUUU...............',
        '..UUUUUUUUUUUUU...............',
        '..UUUUUUUUUUUUU...............',
        '.UUUUUUUUUUUUUU...............',
        '.UUccccccccccc................',
        'UUcccccccccccc................',
        'Uc...ccccccccc................',
        '.....ccc..ccc.................',
        '.....cc....cc.................',
      ],
    }],
  },
};
