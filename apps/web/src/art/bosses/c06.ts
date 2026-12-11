// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 윤회마군(輪廻魔君), the chapter 6 boss and master of 혼돈문, the ring of a loop that never ends, facing left
 * at the hero, 40 x 38. Behind his head stands the sect's mark, the broken ring: a brass wheel 22 cells across,
 * two thick and lit gold, six verdigris neon studs set evenly round it, cut on the hero's side with the arc
 * below the cut set one cell out of true, so it turns and turns and never closes. Under it a stern face with
 * pale verdigris eyes and a long grey beard, crowned in steel with three points and a verdigris stud. The widest
 * shoulders of the six, in steel plates; a heavy ink robe with a verdigris inner collar; his hands meet hidden
 * in his sleeves before his chest. A verdigris sash with 혼돈문's knot, the neon lit in its middle. A great ink
 * cape spreads back to the right and down to the floor, its verdigris lining showing at the edge with a broken
 * line of neon, its hem torn. Lit from the top left. What must read: the broken ring behind him.
 */
export const ROWS: readonly string[] = [
  '................kkGGGGGGGkk.............',
  '...............kGGnbbbbbbGGk............',
  '.............kkGbbkkkkkkkbbGkk..........',
  '............kGGbbktkktkkTkbbnGk.........',
  '............kGbkkkttTnTTDkkkbGk.........',
  '...........kGbk..kTTTTTTDk..kbGk........',
  '..........kGGbk.ksssssdddsk.kbGGk.......',
  '..........kGbk..kkkkskkkddk..kbGk.......',
  '..........knbk..kSeSSeSdddk..kbbk.......',
  '..........kGbk..kssssSSdddk..kBbk.......',
  '...........kk..kksssSSSddsk..kBbk.......',
  '................kyddyddSdsk..kBbk.......',
  '................kkdyddydkk...kBbk.......',
  '..........kk.....kkdyddkk....kBnk.......',
  '......kkkkGbkkkkkkkkdykkkkkkkkBbkkk.....',
  '.....ktttttTThhhhkvvgvvkhhhhttttTTTk....',
  '....ktttTTTTTThhhhkwvvkhhhhttTTTTTTTk...',
  '....kttTTTTDDDhhhhhkvkhhhhiTTTTTDDDDk...',
  '....kTTTTTDDDhhhhhhhhhhhhhiiTTTDDDDDvk..',
  '.....kTTDDDDhhhhhhhhhhhhhhiiiTDDDDDivk..',
  '......kkkHHhhkHHHHHHHHHkhiiiiiiiiiiiivk.',
  '........kHhhhkhhhhkhhhhkhiiiiiiiiiiiwnk.',
  '........kHhhhkiiiikiiiikhiiiiiiiiiiiwnk.',
  '........kHhhhhkkkgvkkkkhhiiiiiiiiiiiiwvk',
  '........kHvvvvvvkvnvvvvvvvvvvviiiiiiiwnk',
  '........kHwwwwwwkwvwwwwwwwwwwwiiiiiiiwnk',
  '.......kHHhhhhhhhkvkhhhhiiiiiiiiiiiiiiwv',
  '.......kHHhhhhhhhkwkhhhhiiiiiiiiiiiiiiwv',
  '.......kHHhhhhhhhhkhhhhhiiiiiiiiiiiiiwvk',
  '.......kHHhhhhhhhhhhhhhhiiiiiiiiiiiiiiwv',
  '......kHHhhhhhhhhhhhhhhhiiiiiiiiiiiiiiwv',
  '......kHHhhhhhhhhhhhhhhhiiiiiiiiiiiiiwvk',
  '......kHHhhhhhhhhhhhhhhiiiiiiiiiiiiiiiwv',
  '.....kHHhhhhhhhhhhhhhhhiiiiiiiiiiiiiiwvk',
  '.....kHHhhhhhhhhhhhhhhhiiiiiiiiiiiiiwvk.',
  '.....kHHhhhhhhhhhhhhhhhiiiiiiiiikiiiiwvk',
  '.....kHHhhhhhhhhhhhhhhhiiiiiikiikiiwvkk.',
  '.....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
];

/** 윤회마군's colours: gold and brass for the broken ring (the chapter's accent), steel, ink, verdigris and its neon. */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  G: '#E7B743', // the ring, lit (금박)
  b: '#B08A43', // the ring (놋쇠)
  B: '#7E6230', // the ring, shaded
  n: '#41E0A8', // the ring's studs, the crown's stud, the knot's light and the lining's broken line (녹청 네온)
  t: '#9AA3B0', // steel, lit: crown and shoulder plates
  T: '#5B6472', // steel
  D: '#2B303B', // steel, shaded
  s: '#D9B392', // skin
  S: '#A9805F', // skin, shaded
  e: '#B8F5DC', // the eyes (엷은 녹청빛)
  d: '#3A3640', // hair and beard
  y: '#5E5866', // hair and beard, grey strands
  H: '#68738C', // robe, lit
  h: '#434B5F', // robe (먹)
  i: '#30364A', // robe and cape, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): the inner collar, the cape's lining, the sash and the knot
  w: '#18473A', // verdigris, shaded
};
