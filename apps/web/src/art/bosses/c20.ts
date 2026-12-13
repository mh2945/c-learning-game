// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 대필귀(代筆鬼), the chapter 20 boss, a fighter of 망각곡 who rewrites a text before it is read, the macro with no brackets, facing
 * left at the hero. A hunched old scribe in a rouge robe, a brush stuck through his topknot. His huge glasses are lit and show him
 * the lines already changed. The near hand is steel, and its fingers are thick writing brushes hung by their bamboo, the
 * tips wet with light; under them one broad stroke stays in the air. The belt carries 망각곡's strip of eight lights, here
 * 0011 0000, the bits of the character '0', the chapter's last digit. What must read: the glasses, and apart from them the
 * brush fingers.
 */
export const ROWS: readonly string[] = [
  '..........................b.............',
  '.........................bbB............',
  '.........................bNN............',
  '.........................TTT............',
  '........................ddF.............',
  '.......................yddd.............',
  '...................yyydddddd............',
  '.................yyyttttdddd............',
  '..............tttssteeccTddd..PPpp......',
  '.............tcccTteecccCTdd.PPpppppq...',
  '.............tcwcTtcwwwcCTSdPPppppppqq..',
  '.............tcccTtcccccCTSdPpppppppqq..',
  '.............tcwcTtcwwccCTSdppqpppppqqq.',
  '.............tcccTstcccCTSSdpppqppppqqq.',
  '..............TTTsssTTTTsSSppppqppppqqq.',
  '....ttttttt......ssssshhhhppppppqpppqqq.',
  '..ttTTtTTTtTT....yysPPPhipppppppqpppqqq.',
  '.tTTDtTTDtTTDD..PPPPPPppppppppppqpppqqq.',
  'tTTDtTTDDtTDDThPPPPPpppppppqppppppppqqq.',
  '.tT..tTD.tTDDDhhPPPpppppppqpppppppppqqq.',
  '.tT...fF..bbB.hhPPpppppqppqpppppppppqqq.',
  'bbbB..fF..bbB.hhppppqqqppqqppppppppqqqq.',
  'bbbB..tT..bbB..ippppqqpppqppppppppqqqq..',
  'bbbB.bbbB.bBB...iqqqqpppppppppppppqqqq..',
  'bbBB.bbbB.nBN.....PPpppppppppppppqqqq...',
  'nbBN.bbbB.nN......ttttttttttttttttTTD...',
  '.nN..bbBB..n......TTTwwnnwwwwTTTTTTDD...',
  '.n...nbBN.........TTTTTTTTTTTTTTTTTDD...',
  '......nN..........PPppppppppppppqqqq....',
  '......n..........PPPppppqppppppppqqqq...',
  '.................PPpppppqpppppppppqqqq..',
  '................PPPppppqqpppppppppqqqqq.',
  '.nn.............PPpppppqqppppppppppqqqq.',
  'nnnnnnnnnnnnn..PPPppppqqqpppppppppppqqq.',
  'nnNnnnnNnnnnN..PPpppppqqqpppppppppppqqq.',
  '.N....NN..nN...qqqqqqq.qqqqqqqqqqqqqqqq.',
  '.................KKKK....KKKK...........',
  '................KKKKK...KKKKK...........',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#F0A0AE', // robe, lit
  p: '#C65A78', // robe (연지)
  q: '#7E3450', // robe, shaded
  c: '#BDEBD6', // the lenses
  C: '#7FBFA8', // the lenses' far side
  b: '#F2E8D4', // bristles
  B: '#BFAF94', // bristles, shaded
  f: '#B98A4E', // bamboo, lit
  F: '#7D5A34', // bamboo
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells and the text in the lenses
  n: '#41E0A8', // verdigris neon (녹청 네온): the strip, the wet tips and the stroke
  N: '#2E9474', // the stroke, drying
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // soles
  y: '#A6A0A8', // hair and beard, lit
  d: '#5E5964', // hair and beard
  s: '#E3C3A6', // skin
  S: '#A9846C', // skin, shaded
  e: '#F6FFFB', // the lenses' glare
};
