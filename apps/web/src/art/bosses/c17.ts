// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 차용귀(借用鬼), the chapter 17 boss, a fighter of 망각곡 who borrows and never gives back, the memory leak, facing left at the
 * hero. A thin, hollow-cheeked ghost of a man in faded indigo rags, bent under a steel pack frame far bigger than he is. The
 * frame is stuck full of the memory tags he has borrowed: flat plates with one corner cut, each with a light across it, some
 * still lit and some gone dark, the last ones jutting out at the top and the sides. The near hand is held out, palm up, for
 * one more. The frame's foot rail carries 망각곡's strip of eight lights, here 0011 0111, the bits of the character '7', the
 * chapter's last digit. What must read: the tall ragged load and the thin bearer.
 */
export const ROWS: readonly string[] = [
  '..................QQq.......QQq.........',
  '..............tT.QQQq..ooO.QQQq..tT.....',
  '..............tT.Qwwq.oooO.Qwwq..tT.....',
  '..............tT.QQQq.onnO.QQQq..oooo...',
  '..............tTkkkkkkkkkkkkkkkkkOono...',
  '..............ooOkkkkkkkooOkkkkkkkOnO...',
  '.............oooOkkQQqkoooOkkooOkOOOO...',
  '.............onnOkQQQqkonnOkoooOktT.....',
  '.............oooOkQwwqkoooOkonnOkktT....',
  '.............oooOkQQQqkoooOkoooOkktQQQQ.',
  '.............kOkOkQQQqkkOkOkoooOkktqQwQ.',
  '.......ddddd...tQQqqkqkkkQQqkOkOkktkqwq.',
  '.....ddyydddd..QQQqkooOkQQQqkkooOktqqqq.',
  '.....dyydddddd.QwwqoooOkQwwqkoooOktT....',
  '....ddydddddddddQQqonnOkQQQqkonnOktT....',
  '....dsdssdsdddddQQqoooOkQQQqkoooOkktT...',
  '....d.lllslllSddqkqoooOkkqkqkoooOkktT...',
  '....d.elsselsSddtTooOkOkkkooOkOkOkktoooo',
  '...dd.elsselsSddtoooOQQqkoooOkkQQqktOono',
  '...d..SsssssSd.dtonnOQQqkonnOkQQQqktkOnO',
  '...d...ssssSddd.toooOwwqkoooOkQwwqktOOOO',
  '........ssS.dd.dtoooOQQqkoooOkQQQqktT...',
  '........sSSPPdTp.kOkOQQqkkOkOkQQQqkktT..',
  '..........PPpdTpptTkkqooOkkQQqkqooOktT..',
  '.........PPpppTTptTkkoooOkQQQqkoooOktT..',
  's......ssPpuPPpTuuTkkonnOkQwwqkonnOktT..',
  's.s..sssSp..PPpTTuTkkoooOkQQQqkoooOktT..',
  'ssssssSS....PPpppuutttttttttttttttTTDT..',
  '.sssS.......dddddddtTTTwwnnwnnnTTTTDD...',
  '............PPppppuuTTTTTTTTTTTTTDDDD...',
  '..........PPPpp.pppupppuuuu.............',
  '..........PPp...pppuppppuuuuuu..........',
  '..........PsS...ppSuuppppuuuuuu.........',
  '..........sS.....ppS.uppppuu.uuu........',
  '..........sS.....ppS..upppuu...u........',
  '...........ss.....SS...u.pu.............',
  '...........tT.....TD....................',
  '.........KKKK...KKKK....................',
];

export const PAL: Readonly<Record<string, string>> = {
  o: '#E6D6AE', // a memory tag, lit (상아색)
  O: '#AE9870', // a memory tag, shaded
  Q: '#75644E', // a tag gone dark
  q: '#4E4034', // a tag gone dark, shaded
  k: '#1D1A25', // the dark behind the tags
  P: '#7FA0D8', // rags, lit
  p: '#4A6CB0', // rags (쪽빛)
  u: '#2E4580', // rags, shaded
  w: '#18473A', // verdigris, shaded; the strip's dark cells and the dark tags
  n: '#41E0A8', // verdigris neon (녹청 네온): the strip and the tags still lit
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // soles
  y: '#5A5362', // hair, lit
  d: '#2E2733', // hair
  s: '#DCC8B4', // skin
  S: '#A58A78', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#F2F6E8', // the eyes' glint
};
