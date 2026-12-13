// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 백지신군(白紙神君), the chapter 22 boss, lord of 망각곡 and the last of the game, who turns every text into a blank page, the
 * record never saved, facing left at the hero. The old network's cleaning program: there is nobody in the robe. It stands open
 * and dark at the collar; over it, where a face would be, floats one cursor, and over that a crown with three branched
 * uprights. The whole robe is a blank white screen, the lightest large thing in the game, lit verdigris only along the hem
 * and the mouth of the sleeve. The near sleeve is raised, calmly, and before it the letters go out one after the other: whole,
 * broken, gone. The belt carries 망각곡's strip of eight lights, here 0011 0010, the bits of the character '2', the chapter's
 * last digit. What must read: the great white robe, and that nobody is in it.
 */
export const ROWS: readonly string[] = [
  '.....................a..................',
  '.................a..aaa..A..............',
  '................aaa..a..AAA.............',
  '.nnn.............a..aaa..A..............',
  'n...n...........aaa..a..AAA.............',
  'nnnnn............a...a...A..............',
  'n...n...........aaaaaaaAAAA.............',
  'n...n...........ttnttnttnTD.............',
  '........................................',
  '....................ee..................',
  '....................ee..................',
  'NNN...naaa..........ee..................',
  'N..N..naaaaaa...aKKKKKKKKKKb............',
  'NNN...nAaaaaaaaaaaKKKKKKKKbb............',
  'N..N...AaaaaaaaaaaaKKKKKbbAbbb..........',
  '.NN...nAaaaaaaaaaabaaKKbbAAAbbbbb.......',
  '......nAaaaaaaaaaaabaaabAAAAbbbAbb......',
  '......nAaaaaaaaaaAaabaaAAAAAbbbAAbb.....',
  '.......AaaaaaaaaAbaaabaaAAAAbbbAAbb.....',
  '.ww...nAaaaaaaaAbaaaaabaaAAbbbAAAAbb....',
  'w.....nAaaaaaAAbaaaaaaaaAAAbbbAAAAbb....',
  '......nAaaaaAAbaaaaaaaaaAAAbbbbAAAbb....',
  'w..w..nAaaaAAb.aaaaaaaaaAAAbbbbAAAAbb...',
  '..w....AaaaAb..aaaaaaaaaAAAbbbbAAAAbb...',
  '......nAaaAb...ttttttttttttTTDAAAAAbb...',
  '......nAaAb....TTTwwnnwwnwTTDDAAAAAAbb..',
  '......nAAb.....TTTTTTTTTTTTDDDAAAAAAbb..',
  '......nbb......aaaaaaaaaAAAAbbb.bAAAbb..',
  '..............aaaAaaaaaAaAAAAbbbbAAAbb..',
  '..............aaaAaaaaaAaAAAAbbbbbAAbb..',
  '.............aaaAaaaaaaAaAAAAAbbbb......',
  '.............aaaAaaaaaaAAaAAAAAbbbb.....',
  '............aaaAaaaaaaaaAaAAAAAAbbbb....',
  '............aaaAaaaaaaaaAaaAAAAAAbbbb...',
  '...........aaaAAaaaaaaaaAAaAAAAAAbbbbb..',
  '...........aaaAaaaaaaaaaaAaaAAAAAAbbbbb.',
  '..........aaaAAaaaaaaaaaaAaaAAAAAAAbbbbb',
  '..........nnnannnnnannannnnnAnnAnnnnbnnn',
];

export const PAL: Readonly<Record<string, string>> = {
  a: '#F8FBFA', // the blank robe
  A: '#D3DFE0', // the blank robe, a fold
  b: '#A3B5BC', // the blank robe, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells, and what is left of a letter
  n: '#41E0A8', // verdigris neon (녹청 네온): the strip, the crown's studs, the edges of the robe and a letter still whole
  N: '#2E9474', // a letter going out
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#12131C', // nobody inside
  e: '#D8FFEF', // the cursor where a face would be
};
