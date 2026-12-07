// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * The hero, an apprentice typesetter (견습 식자공), 24 x 38 and seen from the front: a seal-red headband
 * knotted at the side, an indigo jacket under an ink-spotted apron tied with a red cord, and a brass
 * composing stick held in both hands with a few lead sorts set in it. Lit from the top left.
 */
export const HERO_ROWS: readonly string[] = [
  '........................',
  '..........kkkk..........',
  '........kkhhhhkk........',
  '.......khHHhhhhhk.......',
  '......khHHhhhhhhhk......',
  '.....khHhhhhhhhhhhk.....',
  '.....krrrrrrrrrrrrk.....',
  '.....kRRRRRRRRRRRRkkk...',
  '.....khsssssssssshkrrk..',
  '.....khsssssssssshkRrk..',
  '.....khsskssssksshkkRk..',
  '.....khsskssssksshkk.k..',
  '.....kscsssssssscsk.....',
  '.....ksssssmmssssSk.....',
  '......ksssssssssSk......',
  '.......kkkSSSSkkk.......',
  '....kkLjjjwSSwjjjjkk....',
  '...kLLjjjjjwwjjjjjjjk...',
  '...kLjkjaaaaaaaajkjjk...',
  '...kLJkjaaaaaaaajkJjk...',
  '...kLJkrrrrrrrrrrkJjk...',
  '...kLjkjaaaaaaaajkjjk...',
  '...ksskjaaaaaaaajkssk...',
  '...ksskjatTtTtTajkssk...',
  '..ksssggggggggggggsssk..',
  '..kSSkGGGGGGGGGGGGkSSk..',
  '...kk.kaaaaaaaaaAk.kk...',
  '......kaaiaaaaaaAk......',
  '......kaaaaaaaaaAk......',
  '......kAAAAAAAAAAk......',
  '.......kkkkkkkkkk.......',
  '.......kpppkkpppk.......',
  '.......kppPkkpPpk.......',
  '.......kppPkkPppk.......',
  '.......kppPkkPppk.......',
  '......kffffkkffffk......',
  '......kFFFFkkFFFFk......',
  '.......kkkk..kkkk.......',
];

/** The hero's colours. Outline, headband, collar, brass and lead follow the design tokens (§6.1). */
export const HERO_PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  h: '#3A2A2E', // hair
  H: '#5C4148', // hair, lit
  r: '#A82A20', // headband and apron cord (인주)
  R: '#74201A', // headband, shaded
  s: '#F2CBA0', // skin
  S: '#D29E78', // skin, shaded
  c: '#E8957E', // cheeks
  m: '#B86A55', // mouth
  w: '#F6F0E2', // collar (한지 밝은 면)
  j: '#2F4C7A', // jacket
  J: '#223858', // jacket, shaded
  L: '#4468A0', // jacket, lit
  a: '#E9DFC6', // apron
  A: '#C8B996', // apron, shaded
  i: '#4F5463', // an ink spot
  g: '#B08A43', // composing stick (놋쇠)
  G: '#7E6230', // composing stick, shaded
  t: '#A3A9B8', // lead sorts
  T: '#6E7484', // lead sorts, shaded
  p: '#3B3F4D', // trousers
  P: '#2A2D38', // trousers, shaded
  f: '#6B4A2E', // shoes
  F: '#4A321F', // shoes, shaded
};

const EMPTY_ROW = '........................';

/**
 * The red cape, the size of `HERO_ROWS`, with only the cape's cells filled: it hangs behind the hero
 * (outside the silhouette, widening to the shins) and is fastened at the neck with a gold clasp. Laid
 * over the hero, its cells win.
 */
export const CAPE_ROWS: readonly string[] = [
  ...Array.from({ length: 16 }, () => EMPTY_ROW),
  '...kqq.....oo.....qqk...',
  '.kqk................kqk.',
  '.kq..................qk.',
  '.kq..................qk.',
  '.kq..................qk.',
  'kqq..................qqk',
  'kqq..................qqk',
  'kqq..................qqk',
  'kq....................qk',
  'kQ....................Qk',
  'kqq..................qqk',
  'kqqQqq............qqQqqk',
  'kqqQqq............qqQqqk',
  'kqqQqq............qqQqqk',
  'kqqQqqq..........qqqQqqk',
  'kqqQqqq..........qqqQqqk',
  'kQQQQQQ..........QQQQQQk',
  'kkkkkkk..........kkkkkkk',
  ...Array.from({ length: 4 }, () => EMPTY_ROW),
];

const CAPE_PAL: Readonly<Record<string, string>> = {
  q: '#A82A20', // cape (인주)
  Q: '#74201A', // cape folds and hem
  o: '#E7B743', // clasp (금박)
};

/** What each cosmetic is called on screen. A cosmetic missing here is shown by its id. */
export const COSMETIC_NAMES: Record<string, string> = { 'cape-red': '붉은 망토' };

/** `top` laid over `base`, cell by cell: a filled cell of `top` wins. */
function overlay(base: readonly string[], top: readonly string[]): string[] {
  return base.map((row, y) => {
    const over = top[y] ?? '';
    return [...row]
      .map((cell, x) => {
        const upper = over[x] ?? '.';
        return upper === '.' ? cell : upper;
      })
      .join('');
  });
}

/**
 * The hero as the save dresses them. The save has no "worn" field, so every owned cosmetic this art can
 * draw is worn: `cape-red` adds the cape; other ids change nothing (no cosmetics: the base hero).
 */
export function heroSprite(cosmetics: readonly string[]): { rows: string[]; pal: Record<string, string> } {
  if (cosmetics.includes('cape-red')) return { rows: overlay(HERO_ROWS, CAPE_ROWS), pal: { ...HERO_PAL, ...CAPE_PAL } };
  return { rows: [...HERO_ROWS], pal: { ...HERO_PAL } };
}
