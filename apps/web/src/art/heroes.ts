import type { FactionId } from '@clg/core';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.
//
// Every hero keeps the stock body's grid: 24 x 38, the head in the top rows, the shoulders on row 16 and
// the feet on the last row. So the stage, the level-up effect and the one cape overlay (sprites.ts) fit
// them all. Each stands three-quarters on, facing right at the boss, lit from the top left inside a 1px
// ink outline.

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
 * the brass hilt up and forward, the ink scabbard slanting down and back under the sleeve. What must read:
 * the white robe and the slanted sword.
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
  '.....khhhhhsssssssk.....',
  '.....khhhhsSskssksk.....',
  '.....khhhhsSskssksk.....',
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
  '....kWwvIIkkWNNsSGkk....',
  '....kwvIkkWNNnnkkkk.....',
  '....kkkkWNNnnkkwwvk.....',
  '....kWwNNnnkkvwwwvvk....',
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

/** 무당's colours: 한지 white for the robe, indigo (쪽빛) for the trim, brass and gold for the hilt. */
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
  f: '#3B3F4D', // shoes
  F: '#2A2D38', // shoes, shaded
};

/**
 * 소림: a shaved head with three marks on the brow; an ochre robe with a dark kasaya over the far shoulder and
 * a seal-red mala round the neck; the right hand, its forearm across the chest in a wide sleeve, holds upright a
 * staff longer than the body, ringed in brass at both ends. What must read: the shaved head and the upright
 * staff.
 */
const SORIM_ROWS: readonly string[] = [
  '..................kkkk..',
  '..........kkkk....kgGk..',
  '........kksssskk..kyGk..',
  '.......ksLLssssSk.kgGk..',
  '......ksLLssssssSkklOk..',
  '.....ksLssssssssSSklOk..',
  '.....kssssssdsdsdSklOk..',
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
  '....kaaaaebbbexxXbklOk..',
  '....kaaaabrbrxxXbBklOk..',
  '....kaaaabbexxXbbBklOk..',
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
  '....kkkkkkkkkkkkkkklOk..',
  '.......kpppkkpppk.klOk..',
  '.......kpPPkkpPPk.kgGk..',
  '.......kpPPkkpPPk.kyGk..',
  '......kffffkkffffkkgGk..',
  '......kFFFFkkFFFFkkkkk..',
  '.......kkkk..kkkk.......',
];

/** 소림's colours: ochre (the cover's 치자) for the robe, a dark brown kasaya, seal-red beads, wood and brass. */
const SORIM_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  L: '#FBE3C4', // the shaved head's shine
  d: '#B86A55', // the three marks on the brow
  a: '#D4AA52', // robe, lit
  b: '#C2953A', // robe (황토)
  B: '#A97C28', // robe, shaded
  z: '#7A5434', // kasaya, lit
  x: '#553820', // kasaya (짙은 가사)
  X: '#3A2616', // kasaya, shaded
  r: '#A82A20', // prayer beads (인주)
  e: '#D9584A', // prayer beads, lit
  l: '#B98C5C', // staff, lit
  O: '#5E4229', // staff, shaded
  g: '#B08A43', // staff rings (놋쇠)
  G: '#7E6230', // staff rings, shaded
  y: '#E7B743', // staff rings, glint (금박)
  p: '#DCD2BA', // leg wraps
  P: '#A89E86', // leg wraps, shaded
  f: '#6B4A2E', // shoes
  F: '#4A321F', // shoes, shaded
};

/**
 * 마교: long loose hair down the back; a bone half-mask below the eyes with one seal-red stroke; a black long
 * robe with a seal-red belt, gold only as a 1px trim on the collar; the left palm thrust forward, fingers up,
 * a verdigris glint at the fingertips, the right fist at the hip. What must read: the black silhouette and the
 * red belt.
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
  '...khhhHhhhWrWWwwvk.....',
  '...khhhHhhhWwrwwvvk.....',
  '...khhhhhhhkwwwvvk......',
  '...khhhhhhkSSkkkk...kg..',
  '..khhhhkllySyddddk.kssk.',
  '..khhhkllllyddddddkksSk.',
  '..khhkllllddyddddkkksSk.',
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

/** 마교's colours: ink black for the robe, bone for the mask, seal red for the belt and the mark, a gold trim. */
const MAGYO_PAL: Readonly<Record<string, string>> = {
  ...SKIN,
  W: '#F6F0E2', // mask, lit
  w: '#DCD2BA', // mask (뼈빛)
  v: '#A89E86', // mask, shaded
  l: '#4F5A70', // robe, lit
  d: '#2E3442', // robe (먹)
  u: '#232835', // robe, shaded
  y: '#E7B743', // collar trim (금박)
  r: '#A82A20', // belt and the mask's mark (인주)
  R: '#74201A', // belt, shaded
  e: '#D9584A', // belt, lit
  g: '#5FD3A8', // the force gathered at the fingertips (녹청 빛)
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
