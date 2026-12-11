import type { FactionId } from '@clg/core';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.
//
// Every hero keeps the stock body's grid: 24 x 38, the head in the top rows, the shoulders on row 16 and
// the feet on the last row. So the stage, the level-up effect and the one cape overlay (sprites.ts) fit
// them all. Each stands three-quarters on, facing right at the boss, lit from the top left inside a 1px
// ink outline.
//
// The factions rose again under a neon city, so each hero carries a few cyber parts (direction §11.2): steel
// on the weapon, the mask or a small device at the head, never a machine limb. The parts' light is the
// faction's own neon (`o` in each palette), drawn only as 1px lines and 1-2px dots; the light on the body
// still comes from the top left. 혼돈문's verdigris neon is the bosses' and never appears here.

/** The outline, skin and hair every hero shares (the values of the hero these replace). */
const SKIN = {
  k: '#1F2430', // outline (먹)
  h: '#3A2A2E', // hair
  H: '#5C4148', // hair, lit
  s: '#F2CBA0', // skin
  S: '#D29E78', // skin, shaded
  c: '#E8957E', // cheeks
  m: '#B86A55', // mouth
} as const;

/**
 * 무당: a black topknot tied with an indigo band whose two ends fly back; a white 도포 with an indigo collar
 * and belt, the wide near sleeve lined in indigo; the left hand at the left hip on the mouth of the scabbard,
 * the brass hilt up and forward, the ink scabbard slanting down and back under the sleeve. Cyber parts: a 1px
 * line of sky-indigo neon down the scabbard from the hilt toward the tip, and behind the ear a small steel
 * receiver (2 x 2) with one neon dot atop it. What must read: the white robe and the slanted sword with its
 * line of light.
 */
const MUDANG_ROWS: readonly string[] = [
  '.........kkkk...........',
  '..kk....kHHhhk..........',
  '.kjjkk.kkiiiikk.........',
  '..kkjjikhhhhhhhk........',
  '...kIIkhHHHhhhhhk.......',
  '..kIk.khHHhhhhhhhk......',
  '...k.khHhhhhhhhhhhk.....',
  '.....khhhhhhhhhsssk.....',
  '.....khhhhhhhsssssk.....',
  '.....khhhohsssssssk.....',
  '.....khhtTsSskssksk.....',
  '.....khhTDsSskssksk.....',
  '.....khhhSssscssSSk.....',
  '......khhSsssssmsSk.....',
  '.......khSssssssSk......',
  '........kkSSSkkkk.......',
  '.....kWWWiiSSwwwwk......',
  '....kWWWWWiiwwwwwvk.....',
  '....kWWWWkwiiwwwwvk.....',
  '....kWWWwkwwiiwwwvk...k.',
  '....kWWwwwkwwiiwwvk.kkyk',
  '....kWWwwwkwwwiiwvkkggyk',
  '....kWwwwvvkiiiiiyggGGk.',
  '....kWwwvIIkWwwssGGGkk..',
  '....kWwvIIkkWNosSGkk....',
  '....kwvIkkWNoonkkkk.....',
  '....kkkkWNoonkkwwvk.....',
  '....kWwNoonkkvwwwvvk....',
  '....kGNnnkkwwvwwwvvk....',
  '....kGnkkwwwwvwwwvvk....',
  '....kkkwwwwwwvwwwvvk....',
  '....kWwwwwwwwvwwwwvk....',
  '....kWwwwwwwvvwwwwvk....',
  '....kkkkkkkkkkkkkkkk....',
  '.......kWWwkkwWwk.......',
  '......kffffkkffffk......',
  '......kFFFFkkFFFFk......',
  '.......kkkk..kkkk.......',
];

/**
 * 무당's colours: 한지 white for the robe, indigo (쪽빛) for the trim, brass and gold for the hilt, steel for the
 * receiver and sky-indigo neon (청람) for the light.
 */
const MUDANG_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  W: '#F6F0E2', // robe, lit (한지 밝은 면)
  w: '#DCD2BA', // robe
  v: '#A89E86', // robe, shaded
  i: '#284A8A', // collar, belt, sleeve lining and ribbons (쪽빛)
  I: '#1B3263', // indigo, shaded
  j: '#4468A0', // indigo, lit
  g: '#B08A43', // hilt (놋쇠)
  G: '#7E6230', // hilt, shaded
  y: '#E7B743', // pommel and guard (금박)
  N: '#4F5463', // scabbard, lit
  n: '#3B3F4D', // scabbard (먹색)
  o: '#6FC3FF', // the line of light down the scabbard and the receiver's dot (청람 네온)
  t: '#9AA3B0', // receiver, lit (강철)
  T: '#5B6472', // receiver
  D: '#2B303B', // receiver, shaded
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/**
 * 소림: a shaved head with three marks on the brow; an ochre robe with a dark kasaya over the far shoulder and
 * a seal-red mala round the neck; the right hand, its forearm across the chest in a wide sleeve, holds upright a
 * staff longer than the body, ringed in brass at both ends. Cyber parts: the staff is a steel core with an
 * amber neon ring a cell inside each brass band; the three brow marks and two beads of the mala glow amber.
 * What must read: the shaved head and the upright staff with its rings of light.
 */
const SORIM_ROWS: readonly string[] = [
  '..................kkkk..',
  '..........kkkk....kgGk..',
  '........kksssskk..kyGk..',
  '.......ksLLssssSk.kgGk..',
  '......ksLLssssssSkklOk..',
  '.....ksLssssssssSSkook..',
  '.....kssssssososoSklOk..',
  '.....ksssssssssssSklOk..',
  '.....ksssssssssssSklOk..',
  '.....ksssssssssssSklOk..',
  '.....ksssSSsskssksklOk..',
  '.....ksssSsssksskSklOk..',
  '.....ksssSssscssSSklOk..',
  '......ksSssssssmsSklOk..',
  '.......kSSssssssSkklOk..',
  '........kkSSSkkkk.klOk..',
  '.....kaabrSSSrzxxxklOk..',
  '....kaaaaebbboxxXbklOk..',
  '....kaaaabrbrxxXbBklOk..',
  '....kaaaabboxxXbbBklOk..',
  '....kaaaakzxxXbbbBkkkk..',
  '....kaaaakkkkkkkkkssSk..',
  '....kaaaaaaaaaaaasssSk..',
  '....kabbbbbbbbbbbkSSSk..',
  '....kbbbbbbbbbbBkkkkkk..',
  '....kbbBBBBBBBBkbbklOk..',
  '....kkBBBBBBBkbbbbklOk..',
  '.....kkkkkkkkabbbbklOk..',
  '....kabbbbbbbbbbbBklOk..',
  '....kabbbbbbBbbbbBklOk..',
  '....kabbbbbbBbbbbBklOk..',
  '....kkkkkkkkkkkkkkkook..',
  '.......kpppkkpppk.klOk..',
  '.......kpPPkkpPPk.kgGk..',
  '.......kpPPkkpPPk.kyGk..',
  '......kffffkkffffkkgGk..',
  '......kFFFFkkFFFFkkkkk..',
  '.......kkkk..kkkk.......',
];

/**
 * 소림's colours: ochre (the cover's 치자) for the robe, a dark brown kasaya, seal-red beads, a steel staff with
 * brass bands, and amber neon (호박) for the light.
 */
const SORIM_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  L: '#FBE3C4', // the shaved head's shine
  o: '#FFB938', // the brow's three marks, the staff's two rings and two beads (호박 네온)
  a: '#D4AA52', // robe, lit
  b: '#C2953A', // robe (황토)
  B: '#A97C28', // robe, shaded
  z: '#7A5434', // kasaya, lit
  x: '#553820', // kasaya (짙은 가사)
  X: '#3A2616', // kasaya, shaded
  r: '#A82A20', // prayer beads (인주)
  e: '#D9584A', // prayer beads, lit
  l: '#9AA3B0', // staff, lit (강철 심대)
  O: '#5B6472', // staff, shaded
  g: '#B08A43', // staff rings (놋쇠)
  G: '#7E6230', // staff rings, shaded
  y: '#E7B743', // staff rings, glint (금박)
  p: '#DCD2BA', // leg wraps
  P: '#A89E86', // leg wraps, shaded
  f: '#6B4A2E', // shoes
  F: '#4A321F', // shoes, shaded
};

/**
 * 마교: long loose hair down the back; a half-mask below the eyes; a black long robe with a seal-red belt, gold
 * only as a 1px trim on the collar; the left palm thrust forward, fingers up, the right fist at the hip. Cyber
 * parts: the half-mask is steel, a respirator with two vents at the mouth and a seal-red neon light for its
 * mark; a 1px seam of the same neon runs from the nape to the jaw; the hand is a human hand, with the force it
 * gathers a 2px neon glow before the palm. What must read: the black silhouette, the red belt and the lit mask.
 */
const MAGYO_ROWS: readonly string[] = [
  '........................',
  '..........kkkk..........',
  '........kkhhhhkk........',
  '.......khHHhhhhhk.......',
  '......khHHhhhhhhhk......',
  '.....khHhhhhhhhhhhk.....',
  '....khHhhhhhhhhhhhk.....',
  '....khHhhhhhhhhhhhk.....',
  '...khHhhhhhhhhhhhhk.....',
  '...khHhhhhhsssssssk.....',
  '...khhHhhhhssksskSk.....',
  '...khhHhhhhssksskSk.....',
  '...khhhHhhhWWWWWwwk.....',
  '...khhhHhhhWWovWvwk.....',
  '...khhhhhhhoWWvwvk......',
  '...khhhhhhkoSkkkk...kk..',
  '..khhhhkllySyddddk.kssk.',
  '..khhhkllllyddddddkksSko',
  '..khhkllllddyddddkkksSko',
  '..khhkllldkddydddlllsSk.',
  '..khhkllddkdddydddddsSk.',
  '..khhkllddkddddyduuukk..',
  '..khhklddukddddddkkk....',
  '...khklddukrrrrrrrRk....',
  '....kksssskeerrrrrRk....',
  '....kkSSSSkddddddduk....',
  '.....kldddkdddddddduk...',
  '.....kldddddddddddduk...',
  '.....klddddddddddddduk..',
  '.....kldddddddddddduuk..',
  '.....klddddddddddddduk..',
  '.....kllddddddddddduuk..',
  '.....kkkkkkkkkkkkkkkkk..',
  '.......kpppkkpppk.......',
  '.......kpPPkkpPPk.......',
  '......kffffkkffffk......',
  '......kFFFFkkFFFFk......',
  '.......kkkk..kkkk.......',
];

/**
 * 마교's colours: ink black for the robe, steel for the mask, seal red for the belt, a gold trim, and seal-red
 * neon (인주 네온) for the light.
 */
const MAGYO_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  W: '#9AA3B0', // mask (강철 반가면)
  w: '#5B6472', // mask, shaded
  v: '#2B303B', // the respirator's two vents
  o: '#FF4A5C', // the mask's mark, the seam from nape to jaw and the force before the palm (인주 네온)
  l: '#4F5A70', // robe, lit
  d: '#2E3442', // robe (먹)
  u: '#232835', // robe, shaded
  y: '#E7B743', // collar trim (금박)
  r: '#A82A20', // belt (인주)
  R: '#74201A', // belt, shaded
  e: '#D9584A', // belt, lit
  p: '#2E3442', // trousers
  P: '#232835', // trousers, shaded
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/** The three faction heroes by faction: what the player looks like. The faction changes looks, never stats. */
export const HEROES: Readonly<Record<FactionId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  mudang: { rows: MUDANG_ROWS, pal: MUDANG_PAL },
  sorim: { rows: SORIM_ROWS, pal: SORIM_PAL },
  magyo: { rows: MAGYO_ROWS, pal: MAGYO_PAL },
};
