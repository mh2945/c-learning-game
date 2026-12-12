import type { FactionId } from '@clg/core';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.
//
// The three heroes follow the user's character concept sheet (docs/superpowers/컨셉아트.png) in the style of the
// direction doc §13: big flat masses of two or three tones, no ink outline, muted colours with the faction's
// colour on the scarf and the weapon, a plain face (a thick lash, tall eyes, a blush, no mouth or nose), feet
// apart as if in mid-step. The body is 32 cells tall; the scarf, the ponytail and the weapon reach past it.
//
// All three share one body: the near shoulder, the belt and the boots are on the same cells, so one cape
// (sprites.ts) and one set of legs (frames.ts) fit them all, and the same C언어 비급서 hangs at the far hip.
// The cape's keys (E, q, Q, Y) are never used here.

/** The grid every hero is drawn on, and the rows they share. The feet stand under the middle column, 22. */
export const HERO_GRID = { w: 44, h: 35, shoulder: 21, waist: 25 } as const;

/**
 * The cells the scarf's tail flies in, behind the near shoulder: these rows, up to column `right`, and the
 * scarf's palette keys. A cape hides it.
 */
export const SCARF_TAIL = { top: 16, bottom: 25, right: 15, keys: '1234' } as const;

/** The C언어 비급서 at every hero's far hip: brass strap and spine, a slate cover and its gold C. */
const BOOK = {
  g: '#87602F', // strap and spine (놋쇠)
  G: '#D8A857', // the C on the cover (금빛)
  P: '#4A4460', // cover
  j: '#2B2740', // cover, shaded
} as const;

/**
 * 무당: blue-black hair tied high in a silver band, the ponytail flying back in three points; a steel receiver
 * at the ear; a violet scarf; a white 도포 with a wide sleeve and a steel pauldron over an indigo under-skirt; the
 * far hand holds a drawn light-sword low toward the boss. What must read: the light-sword.
 */
const MUDANG_ROWS: readonly string[] = [
  '............................................',
  '............................................',
  '............................................',
  '..........aaaa..............................',
  '........aabbbbaa............................',
  '.......abbcccbbbaMM.........................',
  '......abbccccbbbMzmaaaaa....................',
  '.....abbcccbbbbbbmmbbbbbaa..................',
  '....abbbbbbbba.aabbcccccbbba................',
  '....aba.abbba..abbbcccccccbba...............',
  '....ab..abbba..abbbccccccccba...............',
  '....a...abba...abbbcbccccbbba...............',
  '........abba...abbbeeebseebba...............',
  '........aba....aMMmwesssewsba...............',
  '........aa.....amznwesssewsba...............',
  '................annpBsssBpsa................',
  '................abbppsssppst................',
  '..........11111..ab12222222.................',
  '.......11122222221122222223.................',
  '.....11222222222112223322333................',
  '....122222233333.mMm33333333d...............',
  '....2233...11222nmznNrrrdd.rrrrd............',
  '....23....122233RRRdKKKKKK..drrNNG..........',
  '.........122333.RRRdNNGNNNg...NNG...........',
  '.........1233..RRRRdrrrrdgPP...ssz..........',
  '.........233...RRRrdDrrrrgGP..nG.xzz........',
  '...............RRrrdDr2rrjjjd....Zxxz.......',
  '................2223r22.rrrdd.....ZZxz......',
  '................RNNrd223Nrrrdd......Zxz.....',
  '...............RRRsdN223N.rrrd.......Zxzz...',
  '...............RRrrNN33NNN.ddd........Zxxz..',
  '.................KN.....KNN............ZZxz.',
  '................Knn.....KnnN.............Zz.',
  '...............KnzN.....KzNnK...............',
  '...............KKKK.....KKKKKK..............',
];

const MUDANG_PAL: Readonly<Record<string, string>> = {
  ...BOOK,
  1: '#7C79B4', // scarf, lit
  2: '#57528F', // scarf and under-skirt (쪽빛 보라)
  3: '#3C386B', // scarf, shaded
  a: '#1B1C2B', // hair, in shadow (푸른 검정)
  b: '#2A2C41', // hair
  c: '#3D4160', // hair, lit
  s: '#FAE8DE', // skin
  t: '#DFB8A8', // skin, shaded
  p: '#F0B3A9', // blush
  e: '#1C1826', // lash and eye
  w: '#FFFFFF', // white of the eye
  B: '#3A78BD', // the eye's blue
  R: '#E9E5EA', // robe, lit
  r: '#C9C3D1', // robe
  d: '#9790A9', // robe, shaded
  D: '#625C79', // robe, deepest
  K: '#171923', // soles and belt
  N: '#2A2E3D', // trousers and gauntlet
  n: '#464C5F', // boots
  m: '#8992A4', // steel
  M: '#C6CCD7', // steel, lit
  x: '#F4F2EF', // the blade's white-hot core
  z: '#6FC3FF', // neon (청람)
  Z: '#2B8CE3', // the neon's deep step
};

/**
 * 소림: a shaved head under short stubble, two plain marks on the brow; an ochre scarf and sleeves; a cream robe
 * under a mala of dark beads that meets a glowing orb on the chest; the near arm in a black gauntlet; the far hand
 * grips an iron staff taller than the body, a light in its ring. What must read: the staff and its light.
 */
const SORIM_ROWS: readonly string[] = [
  '................................iZZi........',
  '...............................Z....Z.......',
  '..............................Z..yy..Z......',
  '..............................Z.yxxy.I......',
  '..............................i.zxxz.I......',
  '..............................i..zz..I......',
  '...............................i....I.......',
  '...................aaaaa........iiII........',
  '.................abcccccbba......iI.........',
  '................abbcccccccba.....zZ.........',
  '................abbccccccbba.....iI.........',
  '................abbssstsstss.....iI.........',
  '................abbeeesseees.....zI.........',
  '................MMmwesssewss.....zI.........',
  '................mznwesssewss.....zI.........',
  '.................nnpBsssBpss.....zI.........',
  '.................tsppsssppst.....zI.........',
  '...................12222222......iI.........',
  '............111111122222223......iI.........',
  '........11122222112223322333.....iI.........',
  '......11222222333mMm333333oo.....iI.........',
  '.....2233....122nmmnNrrrdoo22223.iI.........',
  '.....23....112221123OoOOoO333NNNNNss........',
  '..........12223311233oozoog...NNNsss........',
  '.........12233.11223rrzyZgPP...sssst........',
  '.........233...112233rrZrgGP.....iI.........',
  '................NnzKr22rrjjj.....iI.........',
  '................NNNKd22.rrrd.....iI.........',
  '................RssdN22NNrrdd....iI.........',
  '................RtsNN33NN.ddd....iI.........',
  '................dddNN..NNN.......zZ.........',
  '.................KN.....KNN......iI.........',
  '................Knn.....KnnN.....iI.........',
  '...............KnzN.....KzNnK....iI.........',
  '...............KKKK.....KKKKKK...iI.........',
];

const SORIM_PAL: Readonly<Record<string, string>> = {
  ...BOOK,
  1: '#DFA14B', // scarf and sleeves, lit
  2: '#B87B35', // scarf and sleeves (황토)
  3: '#87582B', // scarf and sleeves, shaded
  a: '#6F6059', // stubble, in shadow
  b: '#8F7F75', // stubble
  c: '#A99A8D', // stubble, lit
  s: '#F6DDC8', // skin
  t: '#D3A78E', // skin, shaded
  p: '#EAA592', // blush
  e: '#241A1C', // lash and eye
  w: '#FFFFFF', // white of the eye
  B: '#8A5526', // the eye's brown
  R: '#EADBC6', // robe, lit
  r: '#CFBBA3', // robe
  d: '#A38E7A', // robe, shaded
  K: '#1F191B', // soles
  N: '#372D2D', // trousers and gauntlet
  n: '#554744', // boots
  m: '#8B8583', // steel
  M: '#BDB6B0', // steel, lit
  o: '#3A2521', // mala beads
  O: '#6E4A3B', // mala beads, lit
  i: '#6A5856', // iron staff, lit
  I: '#3D3132', // iron staff
  x: '#FFF6D8', // the light's white-hot core
  y: '#FFE2A0', // neon, pale
  z: '#FFB938', // neon (호박)
  Z: '#D26220', // the neon's deep step
};

/**
 * 마교: wild black hair tied up in crimson; red eyes; a torn crimson scarf; a long black coat with a crimson
 * lining; the near arm is a machine, the one big pale mass, red light down it to the fingers (a hand, never a hook
 * or a chain). What must read: the machine arm.
 */
const MAGYO_ROWS: readonly string[] = [
  '............................................',
  '............................................',
  '............................................',
  '............................................',
  '...................ab.a.....................',
  '...............aaa.bbbb.....................',
  '............aaabbba121aaa...................',
  '...........abbbbbaabbabbbaa.................',
  '...........abbbababcccccbbba................',
  '.........abbbbbbabbcccccccbba...............',
  '.........a.abbbabbbccccccccba...............',
  '..........abbbbabbbbbccbcbbba...............',
  '.........aa.abbabbbeeebbeebba...............',
  '............aabbMMmwesssewsbb...............',
  '.............a.amznwesssewsba...............',
  '................annpBsssBpssa...............',
  '.........111...aabbppsssppst................',
  '.....12222222222a.a12222222.................',
  '....12222222222221122222223.................',
  '....222.23333333mMM223322333................',
  '....22...33..12mMMMu33333333d...............',
  '........112222mMzZMuUrrddd.22rrd............',
  '.......1222233mmMmmuU22223332ddNN...........',
  '......122.233..uuuuU3M3333g...dNs...........',
  '......22..23....UUURrrrddgPP...ss...........',
  '......2...2....mMmuRrrrrdgGP................',
  '..............mMMzmUrr3rrjjj................',
  '..............mMmzmUr333rrrdd...............',
  '..............mmmxuU33N33rrrdd..............',
  '...............uuuU33N.N33rrd2..............',
  '..............mzmzu3N..NN32rd2..............',
  '..............u.u2N.....KNN2.2..............',
  '................Knn.....KnnN................',
  '...............KnzN.....KzNnK...............',
  '...............KKKK.....KKKKKK..............',
];

const MAGYO_PAL: Readonly<Record<string, string>> = {
  ...BOOK,
  1: '#B0454E', // scarf, lit
  2: '#82303B', // scarf and coat lining (진홍)
  3: '#59212C', // scarf and coat lining, shaded
  a: '#19151B', // hair, in shadow (따뜻한 검정)
  b: '#2A2329', // hair
  c: '#41363E', // hair, lit
  s: '#F6E2D8', // skin
  t: '#D6AEA0', // skin, shaded
  p: '#E9A59F', // blush
  e: '#1D141A', // lash and eye
  w: '#FFFFFF', // white of the eye
  B: '#B8343F', // the eye's red
  R: '#47404C', // coat, lit
  r: '#342E39', // coat
  d: '#242028', // coat, shaded
  K: '#131116', // soles
  N: '#252128', // trousers and gauntlet
  n: '#3F3942', // boots
  M: '#B9BFC9', // steel, lit
  m: '#828A98', // steel
  u: '#575F6F', // steel, shaded
  U: '#343A47', // steel, deepest
  x: '#FFE4E0', // the arm's white-hot core
  z: '#FF4A5C', // neon (인주)
  Z: '#C42A36', // the neon's deep step
};

/** Each faction's hero, facing right at the boss. */
export const HEROES: Readonly<Record<FactionId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  mudang: { rows: MUDANG_ROWS, pal: MUDANG_PAL },
  sorim: { rows: SORIM_ROWS, pal: SORIM_PAL },
  magyo: { rows: MAGYO_ROWS, pal: MAGYO_PAL },
};
