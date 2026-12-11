// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 쌍갈래 검마, the chapter 5 boss: a 혼돈문 swordsman who blurs every fork in the road like an unpaired else,
 * facing left at the hero, 40 x 38. Black hair in a high tail flying back, a forelock and side locks, a headband
 * half seal red and half verdigris whose two verdigris ties fly back under the tail of hair, torn at the ends;
 * a fierce grimace. His robe parts down the middle, seal red in front and
 * verdigris behind, belted in ink with 혼돈문's knot, the neon lit in its middle. In a wide stance he spreads
 * two light-swords at different heights: the near hand raises one high toward the hero, its blade seal neon;
 * the far hand holds the other out low behind him, its blade verdigris neon. Each blade is a 1px line of light
 * with a 1px dimmer glow beside it, past a brass guard. Lit from the top left. What must read: the two swords
 * splitting apart.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '.N......................................',
  '.rN..............kkkkkk.................',
  '..rN............kddddddkkkkk............',
  '...rN..........kdyyyddddyyydkkk.........',
  '....rN........kdqrrrvvvwdddyyydkk.......',
  '.....rN.......kdkksskddddkkddddddk......',
  '......r.G.....kskeskeSdddkkkkkddddk.....',
  '......G.kk...kssssSsSSdddkgggvkkkk......',
  '.......kssk...kssssSSdddskvvkkvvwk......',
  '.......kSSkk..kskkkSSddsk.kvvvwkkwk.....',
  '........kkRrk..ksSSSSSSk...kkkkwwk......',
  '........kRRrrk..kSSSSkkkkk.....kk.......',
  '.........krrrrkkrrrrrvvvvvkk............',
  '..........krrrrRRrrrrvvvvvvvkk..........',
  '...........kkkRRrrrrrvvvvwwvvvkk........',
  '.............kRrrrrrrvvvvwwvvvvvk.......',
  '.............krrrrrrrvvvvwwwvvvkkkG.....',
  '..............krrrrrrvvvvwwkkkksskbG....',
  '..............krrrrrrvvvwwwk..kSSk.nw...',
  '..............krkgvkrvvvwwwk...kkk..nw..',
  '..............khkvnvhhhhhhhk.........nw.',
  '.............kiikwvwiiiiiiivk........nw.',
  '............kRRrrkvkrvvvvvvvvk........nw',
  '...........kRRrrrkwkrvvvvvvvvk.........n',
  '...........kRRrrrrkrrvvvvvvwwwk.........',
  '..........kRRrrrrrrrrvvvvvvwwwk.........',
  '..........kRRrrrrrrrrvvvvvvwwwwk........',
  '.........kRRrrrrrrrrrvvvvvvwwwwk........',
  '..........kHhhhhhkkkkkkkhhhhiik.........',
  '.........kHhhhhhk.......khhhhiik........',
  '........kHhhhhhk.........khhhhiik.......',
  '.......kHhhhhhk...........khhhhiik......',
  '.......kHhhhhhk...........khhhhiik......',
  '.....kkHhhhhhhk...........khhhhiiikk....',
  '....kTTTTDDDDDk...........kTTTDDDDDDk...',
  '...kDDDDDDDDDDk...........kDDDDDDDDDDk..',
  '....kkkkkkkkkk.............kkkkkkkkkk...',
];

/**
 * 쌍갈래 검마's colours: seal red and verdigris split down the robe (the chapter's accent, one to a side), and
 * a light-sword of each: seal neon (the one place a boss lights it, for the split path) and verdigris neon.
 */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  s: '#E4BC98', // skin
  S: '#B48868', // skin, shaded
  e: '#F6F0E2', // the whites of the eyes
  d: '#262230', // hair
  y: '#433D4E', // hair, lit
  R: '#C9463A', // seal red, lit
  r: '#A82A20', // seal red (인주): the front half of the robe; the near blade's glow
  q: '#74201A', // seal red, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): the back half of the robe, the headband's torn ties and the knot
  w: '#18473A', // verdigris, shaded; the far blade's glow
  N: '#FF4A5C', // the near blade (인주 네온)
  n: '#41E0A8', // the far blade and the knot's light (녹청 네온)
  G: '#E7B743', // the guards (금박)
  b: '#B08A43', // the guards, shaded (놋쇠)
  H: '#68738C', // trousers, lit
  h: '#434B5F', // trousers and belt (먹)
  i: '#30364A', // trousers and belt, shaded
  T: '#5B6472', // boots, lit
  D: '#2B303B', // boots
};
