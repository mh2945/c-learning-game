import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 개복사(開腹師), the boss of the fourth chapter of C++, a fighter of 만상공방: the class without `private`. Anybody may reach in
 * and set any number. A friendly old watchmaker with his sleeves rolled up, a leather apron and a lamp on his forehead. His
 * own chest is a brass case whose door stands wide open on its hinges, his far hand on its edge: look inside. There a gear
 * turns a copper cog, and the needle of a dial points at whatever he likes. The fingers of his near hand are a screwdriver,
 * a key and another screwdriver. At the belt hangs 만상공방's owner's plate.
 * What must read: the chest standing open, and the gears in it.
 */
export const ROWS: readonly string[] = [
  '...............sssssss..................',
  '.............ssssssssssh................',
  '..........YMMmmmmmmmmmmmhh..............',
  '.........YWWMmsssssssshhhhh.............',
  '.........MWWMmsssssssshhhhh.............',
  '..........MMmshhsssshhhhhhhh............',
  '............slllsssslllSshhh............',
  '............slessssslessSshh............',
  '............slessssslessSShh............',
  '....III.....sclsssscllssSSh.............',
  '....III.....scsssssccsssSh..............',
  '.....i......hhhhhhhhhsssS.........YMMM..',
  '.....i......hhhhhhhhhssS......YMMMMMMM..',
  '.....i.......YMMMMMMMMMMMm..YMMddddddM..',
  '.....MM.....YMxxxxxxxxdddmm.YMdmmmmmmM..',
  '.....sss...MxxxxxxxxxdWWldxm.MdmYmmYmM..',
  'MMMMMssss.AMxxxxxxxxdWWWlWdmaMdmmmmmmss.',
  'M.MmmsssSAAMxxxxMxxxdWWlWWdmbMdmddddsss.',
  'M.M..ssSSAAAxMxMMMxMdWWWWWdmbMdmdmmdmSS.',
  '...iiSSSAAAaaxMMMMMxxdWWWdxmbMdmdmmdsss.',
  '..ii..bAAAaaxMMmxmMMxxdddxxmbMdmddddmSS.',
  '.II....bbaaMMMMxYxMMmxCxCxxmbMdmmmmmsss.',
  'III.....bbaMxMMmxmMmxCCCCCxmbMdmYmmYmSS.',
  '.I........aMxxMMMmmxxxCxCxxmYMdmmmmmmM..',
  '..........aMxMxMmmxmxCCCCCxmYMmmmmmmmM..',
  '..........aammxxmxxxxxCxCmdbb.mmmmmmmm..',
  '...........Rrmmmmmmmmmmmmdrq......dddd..',
  '...........KKKKKKKKKKKKKKKKK............',
  '...........rYMMMMMMmrMrIrrrr............',
  '...........RMxxxxmLmrrrrrrrqq...........',
  '...........RMxxxxmLmqqqqqqrqq...........',
  '..........RRmmmmmmmdrrrrrrrrq...........',
  '..........Rrrrrrrrrrrrrrrrrrqq..........',
  '..........Rrrrrrrrrrrrrrrrrrqq..........',
  '..........qqqqqqqqqqqqqqqqqqq...........',
  '............jjjjK....jjjjK..............',
  '...........YMmmmd....YMmmd..............',
  '..........KKKKKKK....KKKKKKK............',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#C4B8AC', // hair and moustache
  s: '#E6BE9C', // skin
  S: '#B4876A', // skin, shaded
  c: '#DDA088', // blush
  l: '#1D1615', // lash and eye, the needle
  e: '#C6F24E', // the whites of the eyes: the works' lime neon (연둣빛 네온)
  A: '#CDBFAE', // shirt, lit
  a: '#9F9082', // shirt (잿빛)
  b: '#6C6058', // shirt, shaded
  R: '#8A5B3E', // apron, lit
  r: '#63402D', // apron (가죽)
  q: '#432A1F', // apron, shaded
  I: '#D2C9BF', // a tool's blade
  i: '#968C83', // a tool's shaft (무쇠)
  j: '#3A3230', // trousers
  K: '#1B1717', // belt and soles
  Y: '#F8DC8C', // brass, its glint
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  C: '#C9794A', // the small copper cog (구리)
  W: '#FFF4D6', // the dial's face, and the light on the forehead
  x: '#100C0B', // the dark of the chest, and the owner's empty slot
  L: '#C6F24E', // the running lamp, lime neon
};

/** The standing arm. The sleeve lies over the edge of the case. */
const CUT = [[0, 9, 8, 23], [9, 14, 13, 23]] as const;

/** The shirt and the case's rim under the sleeve. */
const SIDE = {
  x: 9,
  y: 14,
  rows: [
    '.....',
    '..AAA',
    '.AAAa',
    '.AAaa',
    '.Aaaa',
    '.Aaaa',
    '.aaaa',
    '.aaaa',
    '.aaaa',
    '.aaaa',
  ],
} as const;

/**
 * The blow: the tools go up, swing out and come down with the key first, as into another's chest. The gears turn a tooth
 * with each drawing, and the needle with them.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: [SIDE],
    draw: [{
      x: 11,
      y: 13,
      rows: [
        '..YMMMMMMMMMMMm..',
        '.YMxxxxxxxxdddmm.',
        'MxxxxxxxxxdWWWdxm',
        'MxxxxxxxxdWWWWWdm',
        'MxxMxxxMxdWWllldm',
        'MxxMMMMMxdWWWWWdm',
        'MMMMMMMMMMdWWWdxm',
        'MxMMmxmMMxxdddxxm',
        'MxMMxYxMmxxxCxxxm',
        'MxMMmxmMmxxCCCxxm',
        'MMMMMMmmmmCCxCCxm',
        'MxxMMmmmxxxCCCxxm',
        '.mmMxxxmxxxxCxmd.',
        '..mmmmmmmmmmmmd..',
      ],
    }, {
      x: 0,
      y: -8,
      rows: [
        '....III....',
        '....III....',
        '.I...i.....',
        '.II..i.MMMM',
        '..ii.i.M.M.',
        '...i.i.M...',
        '...ii..M...',
        '....MMMM...',
        '....ssss...',
        '....ssss...',
        '....ssSS...',
        '....sssS...',
        '...AAAAa...',
        '...AAAaab..',
        '...AAAaab..',
        '...AAAaab..',
        '....AAAaab.',
        '....AAAaab.',
        '....AAAaaab',
        '.....AAaaab',
        '.....AAAaaa',
        '......AAAaa',
        '.......AAaa',
        '........baa',
        '.........bb',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: [SIDE],
    draw: [{
      x: 11,
      y: 13,
      rows: [
        '..YMMMMMMMMMMMm..',
        '.YMxxxxxxxxdddmm.',
        'MxxxxxxxxxdWWWdxm',
        'MxxxxxxxxdWWWWWdm',
        'MxxxxMxxxdWWlWWdm',
        'MxMxMMMxMdWlWWWdm',
        'MxxMMMMMxxlWWWdxm',
        'MxMMmxmMMxxdddxxm',
        'MMMMxYxMMmxCxCxxm',
        'MxMMmxmMmxCCCCCxm',
        'MxxMMMmmxxxCxCxxm',
        'MxMxMmmxmxCCCCCxm',
        '.mmxxmxxxxxCxCmd.',
        '..mmmmmmmmmmmmd..',
      ],
    }, {
      x: -13,
      y: 8,
      rows: [
        '...II..................',
        '..III..................',
        '.III.ii................',
        '.......ii..............',
        '.........MM............',
        'MMMMMMMMMMssss.........',
        'M.M....mmmsssssA.......',
        'M.M.......ssssSAAAA....',
        '.......iiMssSSSAAAaaa..',
        '.II.iii....SS..bAAaaaa.',
        '.III.............baaaaa',
        '..II...............baaa',
        '.....................bb',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: [SIDE],
    draw: [{
      x: 11,
      y: 13,
      rows: [
        '..YMMMMMMMMMMMm..',
        '.YMxxxxxxxxdddmm.',
        'MxxxxxxxxxlWWWdxm',
        'MxxxxxxxxdWlWWWdm',
        'MxxMxxxMxdWWlWWdm',
        'MxxMMMMMxdWWWWWdm',
        'MMMMMMMMMMdWWWdxm',
        'MxMMmxmMMxxdddxxm',
        'MxMMxYxMmxxxCxxxm',
        'MxMMmxmMmxxCCCxxm',
        'MMMMMMmmmmCCxCCxm',
        'MxxMMmmmxxxCCCxxm',
        '.mmMxxxmxxxxCxmd.',
        '..mmmmmmmmmmmmd..',
      ],
    }, {
      x: -13,
      y: 14,
      rows: [
        '...................AAAa',
        '.................AAAaaa',
        '...............AAAaaaab',
        '.............AAAaaaab..',
        '...........sAAaaaab....',
        '..........sssAaab......',
        '.........sssSSbb.......',
        '...III.iMsssSS.........',
        '...IIIii.MssSM.........',
        '...II...MM..i..........',
        '.......MM...i..........',
        '......MM....ii.........',
        '....MMM......i.........',
        '...M.MM.....III........',
        '....M.......III........',
        '.....M.................',
      ],
    }],
  },
};
