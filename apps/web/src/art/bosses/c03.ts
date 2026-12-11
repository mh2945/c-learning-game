// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 역산마(逆算魔), the chapter 3 boss: a broad-shouldered 혼돈문 giant who twists precedence, overflow and the
 * sign of a remainder, facing left at the hero, 40 x 38. A small bun tied with a brass ring, cropped hair, heavy
 * brows over small fierce eyes and a thick black beard; a torn ink cloth tied at his neck, lined in verdigris,
 * flies back over a layered steel guard on the far shoulder; an open verdigris vest over a bare chest. His near
 * fist holds up a big brass-framed abacus upside down, the beam low with one bead under it, its beads a
 * calculator: the counted ones lit in verdigris neon. A bundle of thick cables is wound round his waist for a
 * belt, a loop hanging at the hip, and 혼돈문's knot is tied over it, the neon lit in its middle. Wide trousers
 * and heavy boots. Lit from the top left. What must read: the abacus held upside down.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '.....................kkk................',
  '....................kdyk................',
  '..................kkkGbkkk..............',
  '.................kdyyyddddk.............',
  '.................kaassssddk.............',
  'kkkkkkkkkkkkkkkk.kkkskkksdk.............',
  'kGGGGGGGGGGGGGbk.kseSseSsdk.....kk.k....',
  'kGxTxxTxxTxxTxbkkssssssSSdk.kkkkHHkHk...',
  'kGBTBxTxBTBxTxbk.kdddssSddkSHHhhhhvwk...',
  'kGxTxBTBxTxBTBbk.kdmmddddkSShhvvwwkk....',
  'kGTnTxTxxTxxTxbk.kdyddddkSSSwkkkkkkk....',
  'kGxTxTnTTnTTnTkkkkkdddksssssvkttttTTTk..',
  'kbBBBBBBBBBBBkaaskvkvssssssskttTTTTTDk..',
  'kbxTxTnTxTxTnkasskvvvssssssskDDDDDDDDk..',
  'kbTnTxTxTnTxTkSSSkvvvssSsssvktTTTTTDDk..',
  'kbBBBBBBBBBBBBkkkssvvsssSssvwkTTTTDDk...',
  'kkkkkkkkkkkkkkkksSSvvssSsssvwwkkkkkkk...',
  '..............kssSSvvvsssssvwwwwssSSk...',
  '...............kvvvvvvssssvwwwwwssSSk...',
  '...............kvvvvvvssssvwwwwwssSSk...',
  '...............kvvvvvvssssvwwwwwssSSSk..',
  '...............kvvkgvkvvvvvwwwwwssSSSk..',
  '..............kycckvnvTyccyccTTycsSSSk..',
  '..............kcTckwvwcTTccyccTccsSSSk..',
  '..............kccykvwkcccyTTccyccsssk...',
  '.............kyccHHkvkhhhhhhhhhhhkkk....',
  '............kcycHHhhkhhhhhhhiiiiik......',
  '............kyccHHhhhhhhhhhhhiiiik......',
  '.............kcycHhhhhhkkhhhhhiiiik.....',
  '..............kHHhhhhhhk.khhhhiiiik.....',
  '.............kHHhhhhhhhk.khhhhiiiik.....',
  '............kHHhhhhhhhhk.khhhhiiiiik....',
  '...........kkHHhhhhhhhhk.khhhhiiiiikk...',
  '..........kTTTTDDDDDDDDk.kTTTDDDDDDDDk..',
  '.........kDDDDDDDDDDDDDk.kDDDDDDDDDDDDk.',
  '.........kiiiiiiiiiiiiik.kiiiiiiiiiiiik.',
  '..........kkkkkkkkkkkkk...kkkkkkkkkkkk..',
];

/** 역산마's colours: tanned skin, black hair, brass (the chapter's accent), steel, verdigris and dark cables. */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  a: '#E7B48A', // skin, lit
  s: '#C98E64', // skin
  S: '#9A6646', // skin, shaded
  e: '#FFF0C8', // the eyes' glint
  m: '#5A2A22', // mouth
  d: '#2A2530', // hair and beard
  y: '#463F4C', // hair and beard, lit; the cables' shine
  G: '#E7B743', // brass, lit (금박)
  b: '#B08A43', // brass (놋쇠): the abacus frame and the ring in the hair
  B: '#7E6230', // brass, deep: the beam and the beads not counted
  t: '#9AA3B0', // steel, lit
  T: '#5B6472', // steel: the abacus rods, the shoulder guard, the cable ties and the boots
  D: '#2B303B', // steel, shaded
  x: '#14171F', // behind the abacus beads
  n: '#41E0A8', // the counted beads and the knot's light (녹청 네온)
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): the vest, the neck cloth's lining and the knot
  w: '#18473A', // verdigris, shaded
  c: '#262A35', // the cables
  H: '#68738C', // trousers and the torn neck cloth, lit
  h: '#434B5F', // trousers and the torn neck cloth (먹)
  i: '#30364A', // trousers and boots, shaded
};
