// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 잔류객(殘留客), the chapter 4 boss: a 혼돈문 ronin who hides behind the newline left in the input buffer,
 * facing left at the hero, 40 x 38. A wide straw 삿갓 worn deep, ribbed and lit on its near side; its rim is
 * bound in verdigris cloth, and only at the near end does a broken thread of verdigris neon light it. Under it
 * the face is in shadow but for one eye's glint and the chin. From the far shoulder a torn ink cloth lined in
 * verdigris flies back. Arms folded in the sleeves of a long ink robe, but the near hand holds up a steel
 * capsule where his gourd would be; one drop leaves it 한지-pale and falls lit in verdigris neon. An under-robe
 * of verdigris at the collar and down the front, a verdigris sash with 혼돈문's knot, the neon lit in its
 * middle; the robe's tattered tail drags behind him. Lit from the top left. What must read: the hat and the
 * falling drop.
 */
export const ROWS: readonly string[] = [
  '...................kk...................',
  '..................kook..................',
  '.................kOqqok.................',
  '................kOqoqook................',
  '..............kkOqoooqook...............',
  '.............kOOqooooqoqqkk.............',
  '...........kkOOOqooooqooqqqk............',
  '.........kkOOOoqoooooqoooqqqkk..........',
  '.......kkOOOooqoooooooqoooqqqqk.........',
  '......kOOOoooqooooooooqooooqqqqk........',
  '.....kqqqqqqqqqqqqqqqqqqqqqqqqqqk.......',
  '.....knnvnggggggvvvvvvvvvvvvwwwwk.......',
  '.............kxxexxSSkkkkk..kkkkk.......',
  '.........kkkkhkxSssSSkhhhhkkHHHHHkkk....',
  '........kssSkHHHvgvvhhhhhhhhkHHhhhhhkk..',
  '........kSSkHHHhhhhhhhkhhiiiikvvvhhhhhk.',
  '........kTTkHhhhhhhhhhkhhiiiikkkvvwkkk..',
  '.......kttTDkiiikgvkikhhhiiiik..kkwk....',
  '.......ktTDDkvvvkvnvvvvvvvvvik....k.....',
  '.......kDDDDkwwwkwvwwwwwwwwwik..........',
  '........kDDkkHHwhkvkhhhhiiiiik..........',
  '.........p..kHHwhkwkhhhhiiiiiik.........',
  '............kHHwhhkhhhhhihiiiik.........',
  '.........n..kHHwhhhhhhhhiihiiik.........',
  '............kHHwhhhhhhhhiihiiiik........',
  '............kHHwhhhhhhhhiiihiiik........',
  '............kHHwhhhhhhhiiiihiiik........',
  '...........kHHhwhhhhhhhiiiiihiiik.......',
  '...........kHHhwhhhhhhhiiiiihiiik.......',
  '...........kHHhwhhhhhhhiiiiiihiiik......',
  '..........kHHhhwhhhhhhhiiiiiihiiiik.....',
  '..........kHHhhwhhhhhhiiiiiiiihiiiik....',
  '..........kHHhhwhhhhhhiiiiiiiihiiiiik...',
  '...........khhhwhhhhhhiiiiiiiiihiiiiik..',
  '...........kkhhhhhhhhhiiiiiiiiihiiiiiik.',
  '..........kfffffhhhhhhiiiiiiiiixiiixiiik',
  '.........kffffffkkkkkkkkkkkkkkkkkkkkkkk.',
  '..........kkkkkk........................',
];

/** 잔류객's colours: weathered straw, an ink robe, verdigris, steel, and 한지 for the drop (the chapter's accent). */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  O: '#C2A672', // straw, lit
  o: '#977D50', // straw (삿갓)
  q: '#6A5536', // straw, shaded: the ribs and the brim's underside
  x: '#151821', // the shadow under the brim and the holes torn in the hem
  e: '#E8F4EC', // the one eye's glint
  s: '#D8B08C', // skin
  S: '#A47A5C', // skin, shaded
  H: '#68738C', // robe and the torn cloth, lit
  h: '#434B5F', // robe and the torn cloth (먹)
  i: '#30364A', // robe, shaded
  t: '#9AA3B0', // steel, lit
  T: '#5B6472', // steel: the capsule
  D: '#2B303B', // steel, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): the rim's binding, the torn cloth's lining, the under-robe, sash and knot
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // the rim's broken thread, the knot's light and the falling drop (녹청 네온)
  p: '#F6F0E2', // the drop as it leaves the capsule (한지빛)
  f: '#8A7A5C', // straw sandals
};
