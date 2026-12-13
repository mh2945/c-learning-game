import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 미완객(未完客), the boss of the fifth chapter of C++, a fighter of 만상공방: the object with a member nobody gave a first
 * value. A boy who walked off the bench too early. One straight line runs down him where the painting stopped: before it
 * orange hair, a warm face and a fresh blue coat, behind it bare riveted plate. The arm and the leg on that side are struts
 * with the street between their bars, and the socket in his bare chest is empty. He has not noticed: he leans in, the
 * finished hand out, sure of himself. At the belt hangs 만상공방's owner's plate.
 * What must read: he came out half made, one arm only its frame.
 */
export const ROWS: readonly string[] = [
  '............hh.hhhPPPP..................',
  '.........hhhhhhhhhPPPPPp................',
  '........hhhhhhhhhhPPpppp..........P.P...',
  '.......hhhhhhhhhhhPppppp........P.P.P.P.',
  '.......hhhHhhhhHhhPpYppp........P.P.P.P.',
  '......hhhHhhhHHhhhpppppp.....PP.PpPpPpP.',
  '......hhHsHhhHsHhhpppppq......PPPppppq..',
  '......hH.ssHHssssHpppppq........Ppppq...',
  '........slllsssslllYpppq.........PPq....',
  '........slessssslespppqq.........PP.q...',
  '........slessssslespppqq.........P.Pq...',
  '........sslsssssslsppqq..........P..q...',
  '........sccssssscccpqq...........P.Pq...',
  '.........ssssssssssqq............PP.q...',
  '...........sTTssSSSqpppPPp.......P..q...',
  '..........TTTttttttPpppppPPp.....PP.q...',
  '........TTTtttttttttYpppppMMm...MMMMMm..',
  '.s....TTTttttuttttttpppppMMMMP.PMMYMMm..',
  '.ss..WTtttttuttttWttpMMMmMMYMPP.MMMMmm..',
  '..sssWwttuu.tttttWttMxxxmMMMMP.P.mmmm...',
  'ssssssw.....TttttWttMxxxxmmmmqqqq.......',
  '.ssssSS.....TttttWttMxxxxmpq............',
  'ssssSS......TttttWttMxxxxmpq............',
  '..ssS........ttttWttpmxxmpPq............',
  '.............ttttWtttpmmppPq............',
  '.............ttttWtttpppYpq.............',
  '............tYMMMMMMmqqqqq..............',
  '............tMxxxxmLmiiiii..............',
  '............TMxxxxmLmPpPpq..............',
  '............TmmmmmmmdYYppq..............',
  '...........TTttttttutPPPPPq.............',
  '..........TTtttttuu....P..Pq............',
  '..........Ttttttu.....P..P.Pq...........',
  '.........TTttttu.......P.P..Pq..........',
  '.........WWwwww.........PMMMMm..........',
  '........hhHHHHj.........PMYMMm..........',
  '.......hhHHHHHj........PPmmmmmq.........',
  '.......KKKKKKKK.......KKKKKKKKK.........',
];

export const PAL: Readonly<Record<string, string>> = {
  h: '#E8944A', // the painted half's hair and boot (주황 머리)
  H: '#B8642C', // hair, shaded
  j: '#7A3C1E', // hair, in its own shadow
  s: '#EBC7A6', // skin
  S: '#B98C6C', // skin, shaded
  c: '#E2A088', // blush
  l: '#1D1615', // lash and eye
  e: '#C6F24E', // the whites of the eyes: the works' lime neon (연둣빛 네온)
  T: '#7DBBC8', // fresh paint, lit
  t: '#4A8A9C', // fresh paint (하늘빛)
  u: '#2E5C6C', // fresh paint, shaded
  W: '#F4EBD8', // the piping, lit
  w: '#C9BCA4', // the piping, shaded
  P: '#CFC2B1', // bare plate and struts, lit
  p: '#A29382', // bare plate, no paint yet (맨 철판)
  q: '#6E6156', // bare plate, shaded
  i: '#37302D', // the bare belt
  K: '#1B1717', // soles
  Y: '#F8DC8C', // a rivet, and the glint on brass
  M: '#D6A044', // brass, lit
  m: '#94662A', // brass (놋쇠)
  d: '#5E3D1C', // brass, shaded
  x: '#100C0B', // the dark of the empty socket, and the owner's empty slot
  L: '#C6F24E', // the running lamp, lime neon
};

/** Both standing arms: the finished one, and the frame from its shoulder on. */
const CUT = [[0, 14, 13, 23], [28, 2, 39, 20]] as const;

/** The coat under the finished sleeve, and the bare shoulder's joint. */
const COAT = {
  x: 10,
  y: 14,
  rows: [
    '.sss',
    '.TTT',
    'TTtt',
    'Tttt',
    '.ttt',
    '..tt',
    '..Tt',
    '..Tt',
    '..Tt',
    '...t',
  ],
} as const;
const JOINT = {
  x: 28,
  y: 16,
  rows: [
    'm.',
    'Mm',
    'Mm',
    'Mm',
    'm.',
  ],
} as const;

/**
 * The blow: the finished hand goes up, swings out and comes down open. The bare arm swings the other way behind him, as a
 * walker's does, and weighs nothing: it belongs to the body, and the street shows through it all the way.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    under: [COAT, JOINT, {
      x: 29,
      y: 16,
      rows: [
        'PPP......',
        'P.PPP....',
        'PP..PMMMm',
        'qqP.PMYMm',
        '..qqPMMMm',
        '....PP..q',
        '....P.P.q',
        '....P..Pq',
        '....P.P.q',
        '....PPppq',
        '...PPpppq',
        '..PPpPpPq',
        '.P.P.P.P.',
        '...P.P.P.',
      ],
    }],
    draw: [{
      x: -1,
      y: -6,
      rows: [
        '.....ss....',
        '....ssss...',
        '....ssss...',
        '...ssssS...',
        's..sssS....',
        'ssssssS....',
        '.sssssS....',
        '...WWw.....',
        '...WWww....',
        '...Tttu....',
        '..Ttttuu...',
        '..Tttttu...',
        '..Tttttu...',
        '..Tttttuu..',
        '..Tttttuu..',
        '...Ttttuu..',
        '...Tttttuu.',
        '...Tttttuu.',
        '....Tttttuu',
        '....Tttttuu',
        '.....TttttT',
        '.....TTttTT',
        '......TTTTt',
        '.......TTtt',
      ],
    }],
  },
  swing: {
    cut: CUT,
    under: [COAT, JOINT, {
      x: 29,
      y: 14,
      rows: [
        '....PMMMm........PPPPP.',
        'PPPPPMYMMPPPPPPPPpp....',
        'P.P.PMMMmP..P..PPppPPPP',
        'PP.PPMMMm.PP.PPPPpp....',
        'qqqq.mmm.qqqqqqqPppPPP.',
        '................PP.....',
        '.................PP....',
      ],
    }],
    draw: [{
      x: -12,
      y: 9,
      rows: [
        '..s....................',
        '..ss...................',
        '...ss..................',
        '.ssssssWW..............',
        'sssssssWwTTTT..........',
        '..sssssWwttttTTT.......',
        'ssssssSWwttttttttTTTT..',
        '.SsssS.wwttttttttttttT.',
        '...SS.....uuuuttttttttT',
        '..............uuuuttttt',
        '..................uuutt',
      ],
    }],
  },
  strike: {
    cut: CUT,
    under: [COAT, JOINT, {
      x: 28,
      y: -8,
      rows: [
        '......P.P..',
        '....P.P.P.P',
        '....P.P.P.P',
        '.PP.PpPpPpP',
        '..PPPppppq.',
        '....Ppppq..',
        '.....PPq...',
        '.....PP.q..',
        '.....P.Pq..',
        '.....P..q..',
        '.....P.Pq..',
        '.....PP.q..',
        '.....P..q..',
        '.....P.Pq..',
        '.....P..q..',
        '....MMMMm..',
        '....MYMMm..',
        '....MMMmm..',
        '...P.mmP...',
        '...PP..q...',
        '..P..Pq....',
        '..PPPq.....',
        '.P..q......',
        '.PPq.......',
        '.qq........',
      ],
    }],
    draw: [{
      x: -11,
      y: 15,
      rows: [
        '.................TTTTt',
        '...............TTttttt',
        '.............TTttttttt',
        '...........TTtttttttt.',
        '.........TTttttttuu...',
        '.......TTttttttuu.....',
        '......WTtttttuu.......',
        '.s...WWwtttuu.........',
        '.ss.sWWWwuu...........',
        '..sssssWw.............',
        '..ssssssw.............',
        's.sssssS..............',
        'sssssssS..............',
        '..sssssS..............',
        '.sssss.ss.............',
        '.ss.ss.S..............',
        '....ss................',
        '....S.................',
      ],
    }],
  },
};
