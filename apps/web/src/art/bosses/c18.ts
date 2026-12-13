// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 괴뢰사(傀儡師), the chapter 18 boss, a fighter of 망각곡 who makes other hands do the work, the function pointer of the wrong
 * type, facing left at the hero. A bald master in a wide gardenia-yellow robe, with a steel headset; on his back a transmitter
 * with a dial and an aerial. He only points, and a few short broken arcs of light go out from his steel glove. In front of
 * him a small jointed machine, half his height, with one lit lens and a fist too big for it, does the striking: there is no
 * string, thread or wire between them. The belt carries 망각곡's strip of eight lights, here 0011 1000, the bits of the
 * character '8', the chapter's last digit. What must read: the master behind and the machine puppet before him.
 */
export const ROWS: readonly string[] = [
  '...................................t....',
  '.......................tT........tttTT..',
  '....................ssstTss........t....',
  '...................sssstTssS....ttttTTT.',
  '..................ssssstTssS.......t....',
  '..................sssssttTsSS..tttttTTTT',
  '..................ddsdddtTTSS......T....',
  '..................lllslltKnTS......T....',
  '..................elsseltKKTSttttttttTT.',
  '....N.............elsselstTTStTTTTTTTTD.',
  '...N..............ssssssssSStTTKKKKTTDD.',
  '...N..n............ssssSSSS.tTKnKKKKTDD.',
  '.....n.........PPPPdddSSSS..tTKKnKKKTDD.',
  '.....n.n..ttt.PPPPPdddhhh...tTKKKTKKTDD.',
  '...N.n.n.ttttTPPPPPPddPhhhppppqqKKKTTDD.',
  '...N.n....tTnTPPPPPPdPpphhhppppqqqTTTDD.',
  '...N..n....TTTpPPPpppppphhhpppppqqqTTDD.',
  '....N..........qqqqPPPppphhpppppqqqTDDD.',
  '......n...........PPPpppphhppppqqqqDDD..',
  '......t...........PPPppppphppppqqqq.....',
  '....tttTT.........PPPpppppppppqqqqq.....',
  '...ttttTTD........PPPpppppppppqqqqq.....',
  '...KKKKKTD........PPpppppppppqqqqq......',
  '...KnnKKTD........PPpppppppppqqqqq......',
  '...KKKKKTD........tttttttttttTTD........',
  '....TTTDD.........TTTwwnnnwwwTTD........',
  'ttt..ggvvKK.......TTTTTTTTTTTTDD........',
  'tttTtKgvvwtT......PPPppppppppqqq........',
  'ttTTTKgvvw.TT....PPPppphhpppppqqq.......',
  'TTTD.ggvvw.KK....PPPppphhpppppqqq.......',
  '.....KTTTK.tT....PPPpphhhhpppppqqq......',
  '...ttTK.KTTD....PPPpppphhhpppppqqq......',
  '..ttTK...KTTD...PPPppphhhhhppppqqqq.....',
  '..tT......TTD...PPPppphhhhhpppppqqq.....',
  '..KK......KKK...PPppphhhhhpppppqqqq.....',
  '..tT......tTD...qqqqq.hhhii.qqqqqqq.....',
  '.ttTD....tTTTD....KKKK....KKKK..........',
  'KKKKK...KKKKKK...KKKKK...KKKKK..........',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#F0D070', // robe, lit
  p: '#CFA03A', // robe (치자색)
  q: '#8E6A28', // robe, shaded
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  N: '#2E9474', // the radio, fading
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // the puppet's joints and visor, the dial, the soles
  d: '#2B2327', // brows and beard
  s: '#E6C2A2', // skin
  S: '#B38A6E', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#FFF3D0', // the eyes' glint
};
