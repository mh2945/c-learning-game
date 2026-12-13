// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 파책객(破冊客), the chapter 21 boss, a fighter of 망각곡 who puts the same page into many books, the thing defined twice, facing
 * left at the hero. A traveller in a grass-green coat with a steel copier on his back. Page after page comes out of its slot
 * and floats over his head to the front, each apart from the next, and every one is the same page: one line and the same
 * red seal. One is in his hand and a wad is under his arm. The belt carries 망각곡's strip of eight lights, here 0011 0001,
 * the bits of the character '1', the chapter's last digit. What must read: the copier and the row of pages all alike.
 */
export const ROWS: readonly string[] = [
  '..................aaaaaA................',
  '........aaaaaA....ahhhhA................',
  '........ahhhhA....aaaaaA................',
  '........aaaaaA....arrraA....aaaaaA......',
  '........arrraA....araraA....ahhhhA......',
  '........araraA....arrraA....aaaaaA......',
  '........arrraA....aaaaaA....arrraA......',
  'aaaaaA..aaaaaA..............araraA......',
  'ahhhhA......................arrraA......',
  'aaaaaA......yydddd.....KKKKKKKKKKKK.....',
  'arrraA....yyydddddd..tttttttttttttTTT...',
  'araraA....yddddddddddtTTTTTTTTTTTTTTDD..',
  'arrraA....hhhhhhhhhiiTTTTTTTTTTTTTTTDD..',
  'aaaaaA....lllslllSddiKKKKKKKKKKKKKTTDD..',
  '..........elsselsSddtnnnnnnKnnnKnnTTDD..',
  '..........elsselsSddtKKKKKKKKKKKKKTTDD..',
  '..........ssssssSSd.tTTTTTTTTTTTTTTTDD..',
  '...........sssSSS...tTTTTTTTTTTTTTTTDD..',
  'aaaaaA......ddSppppqtTTTTTTTTTTTnTwTDD..',
  'ahhhhA....PPPPpaaaaAqTTTTTTTTTTTTTTTDD..',
  'aaaaaA..PPPPPpphhhaApqqaaaaaaaaaaTTTDD..',
  'arrrassPPPPPpppAAAAApqqAAAAAAAAAATTTDD..',
  'ararasSPPPpppqaaaaaApqqaaaaaaaaaaTTTDD..',
  'arrraASPPppqqAAAAAAApqTAAAAAAAAAATTTDD..',
  'aaaaaA..qqqtttttttttttTTTTTTTTTTTTTDDD..',
  '...........TwwnnwwwnTTDDDDDDDDDDDDDDD...',
  '...........TTTTTTTTTTDD.................',
  '...........PPppppppppq..................',
  '..........PPPpppppppppqqq...............',
  '..........PPppppqppppppqqqq.............',
  '.........PPPpppqqpppppppqqqq............',
  '.........PPpppq.qqppppppqqqqq...........',
  '.........Pppqq...qqhhhppqqqqq...........',
  '..........hhhi.....hhhiqqqqq............',
  '..........hhhi......hhhi.qq.............',
  '..........tTT.......tTTD................',
  '.........KKKK.......KKKK................',
  '........KKKKK......KKKKK................',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#BCD86A', // coat, lit
  p: '#7FA63A', // coat (풀빛)
  q: '#4A6A26', // coat, shaded
  a: '#F4F0E4', // the page (한지)
  A: '#C4BCA8', // the page, shaded
  r: '#B83A34', // the seal on every page (인주)
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온): the strip and the scanning light
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // the slot, the dark behind the scanning light, the soles
  y: '#6A4632', // hair, lit
  d: '#3B2620', // hair
  s: '#DDB792', // skin
  S: '#A67C5E', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFF3D0', // the eyes' glint
};
