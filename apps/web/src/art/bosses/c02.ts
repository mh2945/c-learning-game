// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette.

/**
 * 허상수(虛像手), the chapter 2 boss: a 혼돈문 illusionist who plants phantoms (garbage values) in empty
 * vessels, facing left at the hero, 40 x 38. A tall black hat with a verdigris band, long black hair down the
 * back, deep-set eyes with a violet glint, a sneer and a pointed beard; from his neck a torn ink cloth lined
 * in verdigris flies back. A dull violet-grey robe with wide sleeves, both empty: the near one reaches forward
 * with only darkness in its mouth, the far one hangs limp behind. Before the near sleeve floats a phantom hand,
 * not flesh but a violet-grey hologram of broken lines and dots, and broken glyph shards drift up from it in
 * verdigris neon and violet grey. A verdigris sash with 혼돈문's knot, the neon lit in its middle; the inner
 * robe shows at the hem. Lit from the top left. What must read: the empty sleeve and the drifting shards.
 */
export const ROWS: readonly string[] = [
  '.................kkkkkk.................',
  '....n...........kHHhhhhk................',
  '................kHhhhhhk................',
  '................kHhhhhhk................',
  '.f....nn.......kHHhhhhhhk...............',
  '.......n......kgggvvvvvvwk..............',
  '.f...........kkSSSSSyyddyk..............',
  '.........ff.kssssssSyddyyk.......kkkk...',
  '..nn.n......kkkskkkSyddddk....kkkHkHHk..',
  '............kSeSSeSSdyddyk..kkHHHhhhhk..',
  '.f.f.f.....ksssssssSdyddyk.kHhhhhvvkk...',
  'fqfqfqf.....ksssssSSddydk.khhhvvwkk.....',
  'fqqqqq......kskksSSSdddydkhvvwhkk.......',
  '.f.ff........khhSSkkddyddkhhhkk.........',
  '........kkkkkkkkhkhhhHhdkkpkkkk.........',
  '......kkPPPPPPPpphddppppppppqqqk........',
  '.....kPPPPpppppppphdpppppppppqqqk.......',
  '....kPPpppppppppppphdppppppppqqqqk......',
  '...kPPpppppppppppppppppppppppqqqqk......',
  '...kkxxxppppppkppppppppppppppqqqqqk.....',
  '...kkxxxxppppkkpppppppppppqqqqqqqqk.....',
  '...kpkxxxpppk.kgvkpppppppqqqqqqqqqqk....',
  '....kpkxxppk.kkvnvvvvvvvvvvvvqqqqqqk....',
  '.....kppppk..kkwvwwwwwwwwwwwwqqqqqqqk...',
  '......kkkk...kpkvkpppqppppqqqkqqqqqqk...',
  '.............kpkwkpppqppppqqqqqxxxqqqk..',
  '............kPPpkppppqppppqqqqkkxxxqqk..',
  '............kPPpppppqppppqqqqqkkkkkkk...',
  '............kPPpppppqppppqqqqqqk........',
  '...........kPPppppppqppppqqqqqqk........',
  '...........kPPppppppqpppqqqqqqqk........',
  '...........kPPppppppqpppqqqqqqqqk.......',
  '..........kPPppppppqppppqqqqqqqqk.......',
  '..........kPvvpppppqpppqqqqqqqqqqk......',
  '..........kPgvvppppqpppqqqqqqqqqqk......',
  '..........kPgvvwppppppqqqqqqqqqqqqk.....',
  '...........kkHhkkkkHhkkkkkkkkkkkkk......',
  '............kkkk.kkkkk..................',
];

/** 허상수's colours: a dull violet-grey robe (the chapter's accent), ink for the hat and the torn cloth, black hair, verdigris. */
export const PAL: Readonly<Record<string, string>> = {
  k: '#1F2430', // outline (먹)
  P: '#A9A5C2', // robe, lit
  p: '#7D7999', // robe (탁한 보라 회색)
  q: '#585472', // robe, shaded; the phantom hand's faint fill
  x: '#0B0D14', // the darkness inside the empty sleeves
  H: '#68738C', // hat, torn cloth and shoes, lit
  h: '#434B5F', // hat, torn cloth and shoes (먹)
  d: '#24212C', // hair
  y: '#3A3644', // hair, lit strands
  s: '#E8C7A6', // skin
  S: '#BC9476', // skin, shaded
  e: '#E2DCFF', // the eyes' violet glint
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청): hat band, the torn cloth's lining, sash, knot and inner robe
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // the knot's light and the shards (녹청 네온)
  f: '#B9B2E0', // the shards and the phantom hand's broken lines (violet grey)
};
