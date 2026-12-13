import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 무종가객(無終歌客), the chapter 12 boss, a fighter of 망각곡 whose song has no end, the string without its null, facing left
 * at the hero. A singer with his chin thrown up and his hair hanging back, one arm raised behind him and one hand open
 * under the song, in a long slate-blue coat with verdigris hems. He has no mouth: a round steel speaker set in his throat
 * sings, and its sound leaves in short broken steps of light. The belt carries 망각곡's strip of eight lights, here
 * 0011 0010, the bits of the character '2', the chapter's last digit. What must read: the speaker in the throat.
 */
export const ROWS: readonly string[] = [
  '....................ddddd...............',
  '..................ddyyyyddd.............',
  '.................ddyyyyddddd............',
  '...............ssdsdddddddddd...........',
  '...............lllssdddddddddd..........',
  '..............selssllllSddddddd.........',
  '..............selssselsSddddddd.........',
  '.............ssssssselsSTTdddydd........',
  '.N..........ssssssssssSSDTdddydd..S.S...',
  '.N..........sssssssSSSSSSddddydd.SSSS...',
  '...n.........SSSSSSSSSSSSddddyddvSSS....',
  'N..n......ttttTsSSSSSS....dddydppvS.....',
  'N........ttKKKTTsSSSSS....dddypppqv.....',
  '..n..n..ttKnnnKTTSSSSS....ddypppqqqv....',
  '..n..n..tKnKKKnKTSSSSS....ddpppqqqqqv...',
  'N.......tKnKtKnKTSSSvv.....pppqqqqqqqv..',
  'N.n..n..tKnKKKnKTvvvvvwpp.pppqqqqqqqwv..',
  '..n..n..TTKnnnKTDvvvvwwpqqppqqqq..qqw...',
  '.........TTKKKTDpppppppppqqqqqq.........',
  '...n......TTDDDppppppppppqqqqq..........',
  '..........PPppppppppppppqqqq............',
  '..s.s....PPPppppppppppppqqqq............',
  '.ssss..PPPppppppppppppppqqqq............',
  '..ssSvPPPpppqpppppppppppqqq.............',
  '...SSvPpppqqtttttttttttTDqq.............',
  '......qqqq.TTwwnnwwnwTTTDqqq............',
  '...........TTTTTTTTTTTTDDqqq............',
  '...........PPpppp..ppppppqqqq...........',
  '..........PPpppphhhppppppqqqqq..........',
  '..........PPpppqhhhpppppppqqqqq.........',
  '.........PPpppq.hhhhppppppqqqqqqq.......',
  '.........PPppq.hhh.hpppppppqqqqqqqq.....',
  '........PPpppq.hhh..ipppppppqqqqqqqqq...',
  '........PPppq..hhi..iipppppppqqqqqqqqqq.',
  '.........vvv...hh...iii.vvvvvvwwwwwwww..',
  '..............KKKK..KKKK................',
  '.............KKKKK..KKKKK...............',
  '.............KKKKK..KKKKK...............',
];

export const PAL: Readonly<Record<string, string>> = {
  P: '#86A6BC', // coat, lit
  p: '#547490', // coat (청회색)
  q: '#364D66', // coat, shaded
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded; the strip's dark cells
  n: '#41E0A8', // verdigris neon (녹청 네온)
  N: '#2E9474', // the song, fading
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // boots, and the dark in the speaker
  y: '#443A4A', // hair, lit
  d: '#241D29', // hair
  s: '#EBCBB0', // skin
  S: '#B88E74', // skin, shaded
  l: '#1B171F', // lash and eye
  e: '#DDEBF2', // the eyes' glint
};

/** The standing arm and the song in front of him: both go into the blow. */
const CUT = [[0, 8, 6, 19], [0, 20, 9, 25]] as const;

/**
 * The blow: the hand that held the song up lifts it, throws it and beats it down, wave after wave.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: -5,
      y: -6,
      rows: [
        '.......NNN..........',
        '...NNN.....NNN......',
        '.N.............N....',
        'NN...nnn..nn...NN...',
        '.....n.....nn.......',
        '..nn..........n.....',
        '.nn...........nn....',
        '.......s..s....n....',
        '.......ssss.........',
        '....ss.sssS.........',
        '....sssssssss.......',
        '.....ssssssS........',
        '......sssss.........',
        '......sssSS.........',
        '.......SSS..........',
        '.......PPP..........',
        '......vvvvv.........',
        '......Ppppp.........',
        '......ppppp.........',
        '......pppppp........',
        '.......ppppp........',
        '.......ppppp........',
        '.......ppppp........',
        '.......pppppp.......',
        '........pppppPP.....',
        '........ppppppppP...',
        '........ppppppppppP.',
        '.........ppppppppppp',
        '...........qpppppppq',
        '.............qppppqq',
        '................qqq.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -12,
      y: 8,
      rows: [
        '...NN......................',
        '......n....................',
        '..N........................',
        '.N..nn.....................',
        '.N..n......................',
        '....n..ss..................',
        'N......sss.................',
        'N..n.sssssss...............',
        'N..n..sssssssvPP...........',
        '...n..sssssssvpppP.........',
        '...n.ssssssSSvpppppPP......',
        'NN......sSSSpvpppppppPPP...',
        '.N..n..ssS...vppppppppppPP.',
        '....nn.sS......pppppppppppp',
        '..N..n...........pppppppppq',
        '..NN...............qqppppqq',
        '......................qqqq.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -11,
      y: 18,
      rows: [
        'N..n......................',
        'N.........................',
        'N...............PPPPPPPPP.',
        '...n.........vPPPPpppppppp',
        '...n......sssPvppppppppppq',
        'N..n....ssssssvpppppppppqq',
        'NN.n..ssssssssvpqqqqqqqqq.',
        '........ssssSSpvqq........',
        '....nn.sssSSSs............',
        '.NN..nnsS.ssss............',
        '..N.....n.sS.s............',
        '....N...nns...............',
        '....NN....................',
        '........N.................',
        '........NN................',
      ],
    }],
  },
};
