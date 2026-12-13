// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 중경마(重鏡魔), the chapter 14 boss, a fighter of 망각곡 who draws you into the mirror inside the mirror, the recursion with no
 * end, facing left at the hero. His armour is flat mirrors in gold frames: two tall ones standing at his back, a small one
 * for a crown, a skirt of three, each with only a glare across it. The big one on his chest holds one clear copy of him,
 * smaller, with the same mirrors on, and the mirror on that copy's chest holds one smaller still. The near hand reaches
 * out to pull you in. The belt carries 망각곡's strip of eight lights, here 0011 0100, the bits of the character '4', the
 * chapter's last digit. What must read: the smaller and smaller man in the mirrors.
 */
export const ROWS: readonly string[] = [
  '..............GGGGG.....................',
  '..............GmMMg....GGGGGGGGG........',
  '..............GMMNg....GMMmmmmMg........',
  '.GGGGGGGG....dBBBBBd...GMMmmmMMg........',
  '.GMMmmmMg...ddyydddd...GMmmmmMMg........',
  '.GMmmmMMg..ddyyyddddd..GmmmmMMMg........',
  '.GMmmmMMg..dyyydddddd..GmmmMMMMg........',
  '.GmmmMMMg..dssdsddddd..GmmmMMMMg........',
  '.GmmmMMMg..lllsllllSd..GmmMMMMMg........',
  '.GmmMMMMg..elsselssSdd.GmmMMMMMg........',
  '.GmMMMMMg..elsselssSdd.GmMMMMMMg........',
  '.GmMMMMMg..ssssssSSSdd.GMMMMMMNg........',
  '.GMMMMMNg...ssssSSS.d..GMMMMMMNg........',
  '.GMMMMMNGGGGGGGGGGGGGG.GMMMMMNNg........',
  '.GMMMMNHHhggmmGGmMggMgiGMMMMMNNg........',
  '.sBsBHHhhigmmddddMmgMgiiBBBBBBBB........',
  '.s.sHHhhimgMmlsldMMgMgiii...............',
  'ssssGhhiGmggmsssdMggMgiii...............',
  '.sssGhiiGmmmhhsshhMMMgiii...............',
  '..SSB...GmmhGGGGGghMNgiii...............',
  '........GmhhGmdMMgihNgii................',
  '........GmsMGmsMMgNsNgii................',
  '........GMMMGhhhMgNNNgi.................',
  '........GMMMBBBBBBNNNg..................',
  '........GMMMgMgMgiNNNg..................',
  '........GMMMhhNNiiNNNg..................',
  '........BBBBBBBBBBBBBB..................',
  '..........ttttttttttT...................',
  '..........TwwnnwnwwTD...................',
  '......GGGGTTTTTTTTTTDGGGGG..............',
  '......GMmmmGMMmmmmMMgmmMMg..............',
  '.....GmmmMMGmmmmMMMMgmmMMMg.............',
  '.....GmmMMMGmmmMMMMMgmMMMMg.............',
  '.....GmMMMMGmMMMMMMMgMMMMMg.............',
  '....GMMMMMNGMMMMMMMNgMMMMMNg............',
  '....GBBBBBBGBBBBBBBBBBBBBBBB............',
  '..........KKKK.....KKKK.................',
  '.........KKKKK.....KKKKK................',
];

export const PAL: Readonly<Record<string, string>> = {
  m: '#E9F0F6', // mirror, the glare
  M: '#A9BACF', // mirror
  N: '#6A7B99', // mirror, the dark it holds
  G: '#E0B04E', // the frames, lit (금박)
  g: '#A87F3E', // the frames (놋쇠)
  B: '#6E5530', // the frames, shaded
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // boots
  y: '#473D46', // hair, lit
  d: '#272029', // hair
  s: '#EBCDB5', // skin
  S: '#B48D77', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#F4F8FC', // the eyes' glint
};
