// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 등롱행자(燈籠行者), the chapter 19 boss, a fighter of 망각곡 who leads a long line that knows only its next lantern, the
 * linked list, facing left at the hero. A pilgrim in a scarlet robe, under a steel hat shaped like the roof of a lantern,
 * walks with a staff as tall as he is. Behind him three machine lanterns float apart, each a little smaller, with
 * night sky between them and nothing that joins them. The first two are lit verdigris only on the side that faces the next
 * one; the last has no next, so it has no such side. The belt carries 망각곡's strip of eight lights, here 0011 1001, the bits
 * of the character '9', the chapter's last digit. What must read: the pilgrim and the row of floating lanterns.
 */
export const ROWS: readonly string[] = [
  '..........T.............................',
  '.........tTD............................',
  '.tT.......T.............................',
  '.tT.....ttTTD.................t.........',
  '.TD.t..tttTTTD..D............tTD........',
  '.fF.ttttttTTTTTDD...........oooOn.......',
  '.fF..KKKKKKKKKKK............omoon.......',
  '.fF...dsssssdddd............omoon.......',
  '.fF...lllslllSdd............oooOn....tT.',
  '.fF...elsselsSdd.............TTD....oooO',
  '.fF...elsselsSdd..............T.....ommO',
  '.fF...ssssssSSd.......t.............omoO',
  '.fF....ssssSS........tTT............oooO',
  '.fF.....ssSS........tTTTD............TD.',
  '.fF....PPhaappq....oooonnn..............',
  '.tT...PPPPpaappq...oommoOn..............',
  '.fF..PPPPpphaapqq..ommmoOn..............',
  '.ssPPPPPpppphappqq.ommmooO..............',
  'sssPPPPpppppphaaqq.oommooO..............',
  'sssPPPpppqpppphaqq.oooooOO..............',
  '.ssPPPpppqppppphqq..TTTDD...............',
  '.fFPPpppqqppppppqq....T.................',
  '.fFpppppqpppppppqq......................',
  '.fF.qqqttttttttttTD.....................',
  '.fF...TTwwnnnwwnTDD.....................',
  '.fF...TTTTTTTTTTTDD.....................',
  '.fF...PPppppppppqq......................',
  '.fF...PPpppppppppqqq....................',
  '.fF..PPPppppppppppqqqq..................',
  '.fF..PPpppqqpppppppqqqqqq...............',
  '.fF..PPpppqqppppppppqqqqqq..............',
  '.fF.PPPppqqqppppppppqqqqqqq.............',
  '.fF.PPppp.qqqpppppppppqqqqq.............',
  '.fF.Ppppp..qqppppppppqqqq...............',
  '.fF.qqqqq...qqqqqqqqq...................',
  '.fF...tTT.....tTT.......................',
  '.TD..KKKKK...KKKKK......................',
  '.TD..KKKKK...KKKKK......................',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#E07A5A', // robe, lit
  p: '#B8452F', // robe (다홍)
  q: '#7C2A24', // robe, shaded
  a: '#F4EEDF', // the collar
  m: '#FFF6D6', // the lantern's light
  o: '#F0D48C', // lantern paper (한지)
  O: '#B98F4E', // lantern paper, shaded
  f: '#8C6A48', // the wooden staff, lit
  F: '#5C4330', // the wooden staff
  h: '#3C4259', // the collar's ink edge (먹)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온): the strip, and each lantern's side toward the next
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // the shade under the hat, and the soles
  d: '#2B2327', // hair
  s: '#EBCDB5', // skin
  S: '#B48D77', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFF3D0', // the eyes' glint
};
