// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 무성객(無聲客), the chapter 1 boss: a lean 혼돈문 assassin who swallows every sound, crouching low and facing
 * left at the hero, 40 x 38. A hood with a peak over the brow, its verdigris tail streaming back, torn in two
 * at the end; under the peak a dark band with a pair of optical lenses glinting gold, and below them a steel
 * silencer mask over the mouth, its grille shut. The near arm thrusts forward, the fist gripping a short blade
 * in reverse so the blade hangs down from it, a 1px line of verdigris neon down its edge. A verdigris sash with
 * 혼돈문's knot at the front, the neon lit in its middle; wrapped shins, the front knee bent and the back leg
 * stretched out behind. Lit from the top left. What must read: the masked mouth, the one who makes no sound.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '..............kkkkkk....................',
  '............kkHHHHhhkk..................',
  '...........kHHHHhhhhhhk.................',
  '..........kHHHhhhhhhhhhkkkkk............',
  '.........kHHHhhhhhhhhhhhgggvkkk.........',
  '........kkkkkkkkkhhhhhhhvvvgggvkkkk.....',
  '.........kDeDDeDDhhhhhddkkvvvvwwwwwk....',
  '.........kttttttThhhhdddk.kkkkvvwwkwk...',
  '........ktTDTDTTDhhhhdddk.....kkkkkk....',
  '........ktTDTDTDDhhhddddk...............',
  '.........kTTTTTDDhhhddddk...............',
  '..kktkkkkkkkkkkdddddddddkk..............',
  '.kHHhkHHggHHHHdhhhhhhhhhhhk.............',
  '.khhhkhhvvhhHhhdhhhhhhhhdddk............',
  '.khddkddwwddHhhhdhhhhhhddddk............',
  '.kTtTDkkkkkkhhhhhdhhhhhddddk............',
  '.ktTDk......khhhhhdhhhddddk.............',
  '.kntDk......khhhhhhdhhddddk.............',
  '.kntDk......kgvkhhhhhddddk..............',
  '.kntDk......kvnvgggvvvvvvk..............',
  '..kntk......kwvwwwwwwwwwwk..............',
  '..knk......kkvwkHhhhhhhhhk..............',
  '...k.....kkHHkvkhhhhhhhhhhk.............',
  '........kHHHhhkhhhhhhhhhhhkk............',
  '.......kHHhhhhkkkkkhhhhhhhhhk...........',
  '.......kHhhhdkk....kdddddddddk..........',
  '.......kgvvvwk......kkddddddddk.........',
  '.......kHhhhdk........kkdddddddk........',
  '.......kgvvvwk..........kdddddddkk......',
  '........kHhhdk...........kddddddddkkk...',
  '.....kkHHhhhdk............kddddddddddkk.',
  '...kkHhhhhhhdk.............kkkdddddddddk',
  '..kDDDDDDDDDDk................kkDDDDDDDk',
  '...kkkkkkkkkk...................kkkkkkk.',
];

/** 무성객's colours: ink night clothes, verdigris (혼돈문) cloth, steel for the mask and blade, gold lenses. */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  H: '#68738C', // night clothes, lit
  h: '#434B5F', // night clothes (먹빛 야행복)
  d: '#30364A', // night clothes, shaded
  e: '#FFE07A', // the optical lenses (금박 눈빛)
  t: '#9AA3B0', // steel, lit (mask and blade)
  T: '#5B6472', // steel
  D: '#2B303B', // steel, shaded: the lens band and the shut grille
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): hood tail, sash, knot and wraps
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // the knot's light and the blade's edge (녹청 네온)
};
