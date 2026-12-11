import type { FactionId } from '@clg/core';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.
//
// The three heroes follow the user's character concept sheet (docs/superpowers/컨셉아트.png), translated to
// this grid by the direction doc §12.2. Every hero keeps the stock body's grid: 24 x 38, the head in the top
// rows, the shoulder line on row 16 (from the near shoulder at x 4, under the cape's mantle) and the feet on
// the last row. So the stage, the level-up effect and the one cape overlay (sprites.ts) fit them all. Each
// stands three-quarters on, facing right at the boss, lit from the top left inside a 1px ink outline.
//
// What the sheet gives all three: a scarf in the faction's colour wound round the neck, its tail flying back
// inside the cape's cells (so the cape hides it cleanly); a small steel device at the ear with one dot of the
// faction's neon; and the same C언어 비급서 hung at the belt, a 3 x 4 block from (9, 24). Each hero has one
// focal light in its faction's neon (direction §12.1); 혼돈문's verdigris neon is the bosses' and never
// appears here.

/** The outline, skin and mouth every hero shares; each hero sets its own hair. */
const SKIN = {
  k: '#1F2430', // outline (먹)
  s: '#F2CBA0', // skin
  S: '#D29E78', // skin, shaded
  c: '#E8957E', // cheeks
  m: '#B86A55', // mouth
} as const;

/** The C언어 비급서 at every hero's belt: brass on the spine, a slate cover and its gold C. */
const BOOK = {
  g: '#B08A43', // spine and straps (놋쇠)
  p: '#5A5468', // cover, lit
  B: '#3F3A4E', // cover
  U: '#2A2634', // cover, shaded
  a: '#E5C28C', // the C on the cover (금빛)
} as const;

/** Steel for the cyber parts, three steps. */
const STEEL = {
  t: '#9AA3B0', // steel, lit
  T: '#5B6472', // steel
  D: '#2B303B', // steel, shaded
} as const;

/**
 * 무당: blue-black hair tied high with a silver band and a neon gem, the ponytail flying back in spikes; a
 * monocle visor of sky-indigo neon over the near eye, wired to the receiver at the ear; an indigo-violet
 * scarf, its tail behind the near shoulder; a steel pauldron on that shoulder; a cool white 도포 with wide
 * sleeves over an indigo-violet under-skirt; the far hand, in a black gauntlet, holds a drawn light-sword low
 * toward the boss, its blade a 2px line of light past a brass guard with an ink edge under it, so it reads
 * on the paper of the shelf and the character screen as well as on the dark stage. What must read: the
 * light-sword.
 */
const MUDANG_ROWS: readonly string[] = [
  '........kkkk............',
  '...kk..kHHhhk...........',
  '..khhk.kWoWWk...........',
  '.khHhhhhkkkkkkk.........',
  'khHhhhhhHHHhhhhhk.......',
  '.kkhhhhHHhhhhhhhhk......',
  'khhhhhHhhhhhhhhhhhk.....',
  '.kkhkhhhhhhhhhhhhhk.....',
  '....kkhhhhhhhhshhhk.....',
  '.....khhhhhsshsshsk.....',
  '.....khhtTTooossksk.....',
  '.....khhTDDOObssksk.....',
  '.....khhhSssscssSSk.....',
  '......khhSsssssmsSk.....',
  '......kjiiSsssssSk......',
  '.....kjjiiiiiiiiIk......',
  '....kttTkiiiiiiiIwvk....',
  '..kjktoTDkWWWWwwwwvk....',
  '.kjikTTDkWWWvwwwwwvk....',
  '.kiikWWwkWWWWvwwtDDk....',
  'kiiIkWwwkwwwwwvwDDDk....',
  'kiIkkWwwkwwwwwvkSsk.....',
  'kIk.kWwwkDDDDDDkkg......',
  'kk..kWwvkTDDDDDk..o.....',
  '....kWwvkgpBkiik..Oo....',
  '...kWWwvkgaBkIik..kOo...',
  '...kWwwvkgBBkIik...kOo..',
  '...kIiiIkgBUkIik....kOo.',
  '...kkkkkkkkkkIik.....kOx',
  '....kWwwvIiiiiik......kO',
  '....kWwwvIiiiiik.......k',
  '....kWwwvIiiiIik........',
  '....kWvvvIIIIIIk........',
  '....kkkkkkkkkkkk........',
  '.......knnnkknnnk.......',
  '......kffffkkffffk......',
  '......kFFFFkkFFFFk......',
  '.......kkkk..kkkk.......',
];

/** 무당's colours (direction §12.2): cool whites, indigo-violet, steel, and sky-indigo neon (청람) for the light. */
const MUDANG_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  ...BOOK,
  ...STEEL,
  h: '#24223A', // hair (푸른 검정)
  H: '#414058', // hair, lit
  W: '#F4EEF0', // robe, lit
  w: '#D2C8D8', // robe
  v: '#A79DB4', // robe, shaded
  j: '#7074AD', // scarf, lit
  i: '#625B95', // scarf and under-skirt (쪽빛 보라)
  I: '#413C69', // scarf, shaded
  n: '#312E43', // trousers
  o: '#6FC3FF', // the visor, the gem, the pauldron's light and the blade (청람 네온)
  O: '#2B8CE3', // the neon's deep step: the visor's lower row and the blade's lower edge
  b: '#C3E7FC', // the eye seen through the visor
  x: '#F4F2EF', // the blade's tip, its hottest cell
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/**
 * 소림: a shaved head under short grey stubble, two plain marks on the brow; an ochre-amber scarf, belt and
 * sash; a steel pauldron on the near shoulder; a cream robe with yellow-ochre sleeves (the sheet's pixel mini),
 * crossed by a mala of big dark beads that meets a glowing amber orb on the chest; the near arm hangs in a
 * black gauntlet; the far hand grips a dark iron staff longer than the body, a line of amber down it, a ring
 * of light near its foot and a ring head whose upper arc glows round a white-hot core. What must read: the
 * upright staff and the light in its head.
 */
const SORIM_ROWS: readonly string[] = [
  '...................kkk..',
  '..........kkkk....kOOLk.',
  '........kkhhhhkk.kOloLLk',
  '.......kHHhhhhhzkkOoxoLk',
  '......kHHhhhhhhhzkLLoZZk',
  '.....kHhhhhhhhhhzzkLLZk.',
  '.....khhhhhhsssssSklLZk.',
  '.....khhhhsssSsSsSklLZk.',
  '.....khhhssssssssSklLZk.',
  '.....khhhssssssssSkyLZk.',
  '.....khhtosssksskSkyLZk.',
  '.....khhTDsssksskSkyLZk.',
  '.....khhhSssscssSSklLZk.',
  '......khSssssssmsSklLZk.',
  '.......kjiSsssssSkklLZk.',
  '......kjjiiiiiiiIkklLZk.',
  '....kttTkiiiiiiIwvklLZk.',
  '..kjktTTDrWWWWwvuVklLZk.',
  '.kjikTTDkWrWZZWvuVklLZk.',
  '.kiikuVXkWWZooZvDDklLZk.',
  'kiiIkVVXkwwZoOZvDDklLZk.',
  'kiIkkVVXkwwwZZwvksssSZk.',
  'kIk.kXXXkvjiiiiIkSsSSZk.',
  'kk..kDoDkviiiiiIkkklLZk.',
  '....kDDDkgpBkjiwwvklLZk.',
  '....kDTDkgaBkjiwwvklLZk.',
  '....kDDDkgBBkiIwwvklLZk.',
  '....kssSkgBUkiIwwvklLZk.',
  '....kkkkwkkkwwwwwvklLZk.',
  '....kWwwwwwwwwwwwvklLZk.',
  '....kkkkkkkkkkkkkkklLZk.',
  '.....kNnnnnkNnnnnkklLZk.',
  '.....kNnnnMkNnnnMkkoOZk.',
  '.......kWwvkkWwvk.klLZk.',
  '.......kWwvkkWwvk.klLZk.',
  '......kffffkkffffkklLZk.',
  '......kFFFFkkFFFFkkkkkk.',
  '.......kkkk..kkkk.......',
];

/** 소림's colours (direction §12.2): cream, ochre-amber, dark beads and iron, and amber neon (호박) for the light. */
const SORIM_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  ...BOOK,
  ...STEEL,
  h: '#AA9088', // stubble
  H: '#C2A99E', // stubble, lit
  z: '#7D6660', // stubble, shaded
  W: '#F6E1CC', // robe, lit
  w: '#EBCBB5', // robe (크림 승복)
  v: '#C7A08A', // robe, shaded
  j: '#F4B85C', // scarf and sash, lit
  i: '#D99960', // scarf and sash (황토 호박빛)
  I: '#905D3D', // scarf and sash, shaded
  u: '#E2A754', // sleeves, lit (the sheet's yellow ochre)
  V: '#B8843E', // sleeves
  X: '#957155', // sleeves, shaded
  r: '#6D4E44', // prayer beads
  l: '#866F6A', // iron, lit
  L: '#523530', // iron (the staff and the orb's ring)
  Z: '#2E2224', // iron, shaded
  y: '#D07B41', // the line of light down the staff
  o: '#FFB938', // the orb, the staff's ring of light, the gauntlet's and the ear's dots (호박 네온)
  O: '#D26220', // the neon's deep step
  x: '#FFF6D8', // the core in the staff's head, its hottest cell
  N: '#70554D', // trousers, lit
  n: '#392E31', // trousers (숯빛)
  M: '#261D20', // trousers, shaded
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/**
 * 마교: messy black hair with a tuft tied high in a crimson clip; red eyes and no mask; a steel headset at the
 * ear; a crimson scarf; a black robe under an open crimson coat, a crimson belt with a steel buckle; the near
 * arm is a machine (direction §12.2, ruling R21): an angular steel shoulder plate, a 1px line of seal-red neon
 * down the forearm, red knuckles and three separate fingers, no hook and no chain; the far hand a human fist.
 * What must read: the steel arm with its red light.
 */
const MAGYO_ROWS: readonly string[] = [
  '.........kk.............',
  '...k....khHk............',
  '..khk...kiik............',
  '..khhkkkhhhhkk..........',
  '.khHhhhhhHHhhhhkk.......',
  'khhHhhhHhhhhhhhhhk......',
  '.kkhhhHhhhhhhhhhhhk.....',
  'khhhkhhhhhhhhhhhhhk.....',
  '.kkhhhhhhhhhhshhhsk.....',
  '...khhhhhhhssshsssk.....',
  '....khhhtossskssksk.....',
  '....khhhTDsssjssjsk.....',
  '....khhhhSssscssSSk.....',
  '.....khhhSsssssmsSk.....',
  '......kjiiSsssssSk......',
  '.....kjjiiiiiiiiIk......',
  '....kttTkiiiiiiIlduk....',
  '..kjktToDkzldddddzXk....',
  '.kjikTTODkZldddddzXk....',
  '.kiiktTDkZlddddddZXk....',
  'kiiIkDDDkZlddddddZXk....',
  'kIkIkTxTkZlddddddZXk....',
  'kJkkkToTkZiiitiiiZXk....',
  '.k..kToTkZIIITIIksSk....',
  '....kToTkgpBkdddZSSk....',
  '....kTOTkgaBkddddZXk....',
  '....kDDDkgBBkddddZXk....',
  '....kToOkgBUkddddZXk....',
  '...ktkTkTkkkdddddZXk....',
  '...kDkDkDkZddddddZXk....',
  '....k.k.kkZddddddZXk....',
  '.........kZddddddZXk....',
  '.........kkkkkkkkkXk....',
  '.......kddukkdduk.k.....',
  '.......kddukkdduk.......',
  '......kffffkkffffk......',
  '......kFFFFkkFFFFk......',
  '.......kkkk..kkkk.......',
];

/** 마교's colours (direction §12.2): warm black, crimson, cool steel, and seal-red neon (인주) for the light. */
const MAGYO_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  ...BOOK,
  ...STEEL,
  h: '#2A1F26', // hair (따뜻한 검정)
  H: '#3C2C34', // hair, lit
  j: '#C94650', // scarf, lit; the eyes
  i: '#AE3E49', // scarf, belt and the hair clip (진홍)
  I: '#6B3642', // scarf and belt, shaded
  J: '#39232F', // the scarf's torn tips, its deepest fold
  l: '#4C3E49', // robe, lit
  d: '#352C38', // robe and trousers (검은 장포)
  u: '#27222C', // robe and trousers, shaded
  z: '#B8545E', // coat, lit
  Z: '#7A3847', // coat (진홍 겉옷)
  X: '#502D3D', // coat, shaded
  o: '#FF4A5C', // the forearm's line, the knuckles and the headset's dot (인주 네온)
  O: '#C42A36', // the neon's deep step
  x: '#FFE4E0', // the top of the forearm's line, its hottest cell
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/** The three faction heroes by faction: what the player looks like. The faction changes looks, never stats. */
export const HEROES: Readonly<Record<FactionId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  mudang: { rows: MUDANG_ROWS, pal: MUDANG_PAL },
  sorim: { rows: SORIM_ROWS, pal: SORIM_PAL },
  magyo: { rows: MAGYO_ROWS, pal: MAGYO_PAL },
};
