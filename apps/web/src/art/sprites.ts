import type { BossId } from '@clg/core';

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

/**
 * 먹물 도깨비, the chapter 1 boss: a dokkaebi made of spilled ink, facing left at the hero, 40 x 38. A big
 * round head with two bone horns curving forward, heavy brows over two round seal-red eyes with a glint, a
 * bulb nose and a wide grin of fangs and tusks; a splash of wet ink for a mane, sweeping up and back. One arm
 * reaches at the hero with three bone claws; the other holds a brass-studded 도깨비 방망이 up behind the head.
 * A 한지 wrap round the hips, tied with a seal-red cord and inked with a few strokes; short legs in a puddle
 * of its own ink. The ink has a violet sheen so it reads on the dark stage. Lit from the top left. Drawn for
 * this game.
 */
const MEOKMUL_DOKKAEBI_ROWS: readonly string[] = [
  '....kkk..........kkk...............kk...',
  '.....kwkk........kwk..k..........kkllkk.',
  '.....kwwwk..k...kwk..kJk....k....kloolg.',
  '......kwbwk.kk..kwwkkJiJ..kkk...klogoOkG',
  '......kwBBk.kkkkkwBkJjik.kJJ....klooGOk.',
  '......kwBBwkjjjjkkkkkkjJkJik....kloooOk.',
  '.......kkkkkiiiiiiijjjkkJjik....klooogk.',
  '......kJjiiiiiiiiiiiiijjkjjJkkkkkloooOG.',
  '....kkkkkkkiikkkkkkiiiiijkjjJJJJklgooOk.',
  '....kEEeEEkkiEEeEEiiiiiiIkjiiik.kloGoOk.',
  '....kEWWeEkikEeWeEkiiiiiIjkiik.kloooOk..',
  '....EeeeeeEikEeekEkiiiiIIIkiik.klooogk..',
  '....kEeekEkiiEEeEEiiiIIIIIkiiJkkloooOG..',
  '....kEEeEEkiikkEkkiIIIIIIIkiiiJklooOk...',
  '....kkkEkkjjjiiiiIIIIIIIIIkiikkklooOk...',
  '....kjiiikiiIkiiIIIIIkIIIIkik..kloOk....',
  '.....kjiiikkkiIIIIIIkIIIIkiiJk.kloOk....',
  '.....kkkkkkkkkkkkkkkIIIIIkiiiJkkloOk....',
  '.....wwwmwmmwwmwmwkIIIIIkkkkkkkloOk.....',
  '.....b.bkmmmmbmmmbIIIIkkkkkkk.kloOk.....',
  '.........kkmmmmmmkIkkkjkkkjjjkkloOk.....',
  '.......kkkkkkkkkkkkiiiijjjkiijjkOk......',
  '....kkkjijjjkiiiiiiiiiiiiijkiiIjkk......',
  'wbBkjjJJiiiIkiiiiiiiiiiiiiijkIIIkk......',
  '..kjiiiiIIIIkiiiiiiiiiiiiiIIkIIIk.......',
  'wbBjiiIIkkkkkiiiiiiiiiiIIIIIjkkkk.......',
  '..kjIIkkkkkkkkkkkkkkkkkkkkkkk...........',
  'wbBkkk...kEEEEEEEEEEEEEEEEEEk...........',
  '.........kwbssbbbsbbbbssbBEBk...........',
  '.........kwBsbbbBssBBBBsBBBEk...........',
  '.........kkkwBBBkkkkkwBBBBEkk...........',
  '..........kjkkkkkkkkkkkkkk..............',
  '..........kjiIIk....kjiiIk..............',
  '.........kjJIIIk....kJiiIjk.............',
  '.......kkjIIIIIk....kjIIIIjkk...........',
  '......kkkkkkkkkkkkkkkkkkkkkkkkkkk.......',
  '....kkkkjJJJJjjjjjjjjjjjjjjjjjjkkkk.....',
  '........kkkkkkkkkkkkkkkkkkkkkkk.........',
];

/** 먹물 도깨비's colours: violet-sheened ink, bone and 한지 from the paper tokens, seal-red eyes, wood and brass. */
const MEOKMUL_DOKKAEBI_PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  I: '#2B2442', // ink, shaded
  i: '#3D3460', // ink
  j: '#6A5CA6', // ink, lit edge
  J: '#B7ABEE', // wet gloss on the ink
  w: '#F6F0E2', // horns, teeth, claws and the wrap, lit (한지 밝은 면)
  b: '#DCD2BA', // horns, teeth, claws and the wrap
  B: '#A89E86', // horns, teeth, claws and the wrap, shaded
  s: '#4F5463', // ink strokes on the wrap
  e: '#FF7A6B', // eyes (밝은 인주)
  E: '#A82A20', // eye rims and the wrap's cord (인주)
  W: '#FFFFFF', // the glint in the eyes
  m: '#74201A', // mouth
  l: '#B98C5C', // club, lit
  o: '#8A6340', // club (wood)
  O: '#5E4229', // club, shaded
  g: '#E7B743', // brass studs (금박)
  G: '#B08A43', // brass studs, shaded (놋쇠)
};

/**
 * 빈 상자 귀신, the chapter 2 boss (a variable used before it is given a value): a white cloth ghost rising out
 * of an empty wooden type box, facing left at the hero, 40 x 38. A domed sheet whose tip curls back, two
 * slanted empty eye holes and a hollow wailing mouth; one ragged sleeve reaches at the hero, folds fall back
 * into the box. The box's lid stands open behind it, brass at the corners and an open latch; inside it is dark
 * and bare. Three meaningless digits (garbage values) float round it. Lit from the top left. Drawn for this game.
 */
const BIN_SANGJA_GWISIN_ROWS: readonly string[] = [
  '.....................kkkk...............',
  '...................kkwwk................',
  '.nnn.......kkkkkkkkwwCk.................',
  '...n......kwwwwwwwwccCk.................',
  '..n......kwwccccccccCk...........nnn....',
  '..N.....kwcccccccccCk..............n....',
  '..N....kwcccccccccccwk............nn....',
  '.......kwkkccccckkccCk.............N....',
  '.......kkvvkkcckvkccCk...........NNN....',
  '.......kkvvvkckvvkccCk..................',
  '.......kkvvvkckvvkccCk..................',
  '.......kwkkkccckkcccCk..................',
  '.......kwccckkcccccccwkkkkkkkkkkkkkkkk..',
  '.......kwcckvvkcccccccwklllllllllllllg..',
  '.......kwcckvvkcccccccCkooooooooooooOk..',
  '.......kwccckkcccccccccwkoooooooooooOk..',
  '......kkkkkccccccccCcccCkoooooooooooOk..',
  '....kkwwwwkccccccccCccccwkoooooooooOk...',
  '..kkwwwccCkccccccccCccccCkoooooooooOk...',
  '.kwwcccccCkcccCccccCccccCwkkkkkkkkkkk...',
  'kwccccccCCkcccCccccCccccCCkOOOOOOOOOk...',
  'kwcccccCCCkcccCccccDcccCCCkOOOOOOOOOk...',
  'kwCccCCCCCkcccCccccDccCCCCkOOOOOOOOk....',
  'kkkwCCkwCkkwcCcccccDcCCCCCkOOOOOOOOk....',
  'k..kwk.kkkkwcDcccccDcCCCCDkOOOOOOOOk....',
  '....k....kkkwDcccccDCCCCCDkkkkkkkkkk....',
  '.........kOkwDcccccDCCCCCDOOOOOOOk......',
  '........kdddkDkccckDCCCCCkDdddddk.......',
  '.nnn....kkkkkkkcCckkkkkkkkkkkkkkk.......',
  '.n.n....kgGllllkCklkgkllllllllGgk.......',
  '.nnn....kGooooookookGkoooooooooGk.......',
  '...N....klooooooooookooooooooooOk.......',
  '.NN.....kOOOOOOOOOOOOOOOOOOOOOOOk.......',
  '........kloooooooooooooooooooooOk.......',
  '........kloooooooooooooooooooOOOk.......',
  '........kGooooooooooooooooOOOOOGk.......',
  '........kgGOOOOOOOOOOOOOOOOOOOGgk.......',
  '........kkkkkkkkkkkkkkkkkkkkkkkkk.......',
];

/** 빈 상자 귀신's colours: bluish white cloth, wood brown, brass fittings and the pale cyan of the stray digits. */
const BIN_SANGJA_GWISIN_PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  w: '#F4F8FF', // cloth, lit
  c: '#D3DEEF', // cloth (푸른 기 도는 흰색)
  C: '#9CAFCB', // cloth, shaded
  D: '#64789A', // cloth, deep folds
  v: '#0B0E15', // the empty eye holes and mouth
  l: '#B98C5C', // box wood, lit
  o: '#8A6340', // box wood
  O: '#5E4229', // box wood, shaded
  d: '#33241A', // inside the box
  g: '#E7B743', // brass fittings (금박)
  G: '#B08A43', // brass fittings, shaded (놋쇠)
  n: '#8FD8EA', // garbage digits
  N: '#4E8FAE', // garbage digits, shaded
};

/**
 * 주판알 도깨비, the chapter 3 boss (operators): a rust-orange dokkaebi, facing left at the hero, 40 x 38. Its
 * horns are two stacks of brass abacus beads on brass rods, the near one bigger; heavy brows dip over two
 * yellow eyes, a bulb nose, a wide mouth with two tusks up from the jaw; a bristling shock of dark hair behind.
 * It holds an abacus up in front like a shield (a dark wood frame, a beam, brass beads on four rods, some
 * pushed to the beam), grips its corner, and raises the other fist with a brass cuff. A string of brass beads
 * round the neck, a dark wood kilt with brass studs, stocky legs. Lit from the top left. Drawn for this game.
 */
const JUPANAL_DOKKAEBI_ROWS: readonly string[] = [
  '........................................',
  '...............k......k.................',
  '..............kyk....kyk................',
  '.............kygGk..kygGk.k.............',
  '..............kGk....kGk.kk.............',
  '.............kygGk..kygGkllk.kkk........',
  '............kyggGGkkkGGYkoolkllk........',
  '.............kGGYkaaakYkakoolOk.........',
  '.............kkYkssssssssakooOk...kkkkk.',
  '...........kkasssssskkssssakoolkkkaaaaak',
  '............kkkkskkkksssssSkooolkkasssSk',
  '...........kkeeksskeeksssSkkkoOk.kSSssSk',
  '..........kkaSSssssSSsssSSaSkOk..kasSSSk',
  '.........kaaskssssssssSSSSsSkolk.kSSSSSk',
  '.........kssSkssssssSSSSSSkkOOOk..kkkkk.',
  '..........kkkktkkkkktkkSSSSkkkkkkkkkkkk.',
  '............kmtmmmmmtmkSSSk......kggggk.',
  '............kmtmmmmmtmkSSkkk.....kGGGGk.',
  '.............kkkkkkkkkkkkaaakkk..kassSk.',
  '...kkkkkkkkkkkkkkkkkkkkkssssaaakkasssSk.',
  '...kllllllllllllllkasasakssssssakssSSSk.',
  '...klygGxxYxxxYxxykSsSsSksssssssgkSSSSk.',
  '...klGGYxygGxygGxGGkkkkksssssssGSkSSSSk.',
  '...klxYxxGGYxGGYxxYxOksGgGssgGgsSakSSSk.',
  '...klllllllllllllllllkssssgGssSSSSkSSSk.',
  '...klygGxxYxxygGxygGOkssssssSSSSSSkkkk..',
  '...klGGYxxYxxGGYxGGYOksssssSSSSSSSk.....',
  '...klygGxygGxygGxxYxOksssSSSSSSSSk......',
  '...klGGYxGGYxGGYxxYxOkssSSSSSSSSSk......',
  '...klxYxxygGxygGxygGOkkkkkkkkkkkk.......',
  '...klxYxxGGYxGGYxGGYOklglllglllglk......',
  '...klygGxygGxxYxxygGOkOOOOOOOOOOOk......',
  '...klGGYxGGYxxYxxGGYOkkkkkkkkkkkkk......',
  '...klygGxygGxygGxygGOk..kassssak........',
  '...klGGYxGGYxGGYxGGYOk..kassssSk........',
  '...klOOOOOOOOOOOOOOOOk..kasssSSakk......',
  '...kkkkkaassSkkkkkkkkk..kaSSSSSSaak.....',
  '.......kkkkkkk..........kkkkkkkkkkk.....',
];

/** 주판알 도깨비's colours: rust-orange skin, brass, dark wood, yellow eyes and 한지-white tusks. */
const JUPANAL_DOKKAEBI_PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  a: '#EE9A5E', // skin, lit
  s: '#C8622E', // skin (녹슨 주황)
  S: '#8C3D1C', // skin, shaded
  y: '#F6DA86', // brass, glint
  g: '#E7B743', // brass (금박)
  G: '#B08A43', // brass, shaded (놋쇠)
  Y: '#7E6230', // brass, deep
  l: '#7A5434', // dark wood, lit
  o: '#553820', // dark wood
  O: '#3A2616', // dark wood, shaded
  x: '#1E140C', // behind the abacus beads
  e: '#FFE27A', // eyes
  m: '#5A1A10', // mouth
  t: '#F6F0E2', // tusks (한지 밝은 면)
};

/** Each boss's drawing, by boss id. */
export const BOSS_SPRITES: Readonly<Record<BossId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  'c01-boss': { rows: MEOKMUL_DOKKAEBI_ROWS, pal: MEOKMUL_DOKKAEBI_PAL },
  'c02-boss': { rows: BIN_SANGJA_GWISIN_ROWS, pal: BIN_SANGJA_GWISIN_PAL },
  'c03-boss': { rows: JUPANAL_DOKKAEBI_ROWS, pal: JUPANAL_DOKKAEBI_PAL },
};

/** The boss's drawing; a boss with none of its own yet (the later chapters') is drawn as 먹물 도깨비. */
export function bossSprite(id: BossId): { rows: string[]; pal: Record<string, string> } {
  const sprite = Object.hasOwn(BOSS_SPRITES, id) ? BOSS_SPRITES[id] : undefined;
  const { rows, pal } = sprite ?? { rows: MEOKMUL_DOKKAEBI_ROWS, pal: MEOKMUL_DOKKAEBI_PAL };
  return { rows: [...rows], pal: { ...pal } };
}
