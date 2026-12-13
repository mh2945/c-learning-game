import type { Blow } from '../patch.ts';

// Pixel art drawn for this game (no other game's sprites copied or imitated). One string per row,
// one character per cell: '.' is empty, any other character a key of the palette. 40 x 38, in the style of the
// direction doc §13: big flat masses, no ink outline, a plain face.

/**
 * 무성객(無聲客), the chapter 1 boss: a lean 혼돈문 assassin who swallows every sound, crouching wide and facing left
 * at the hero. A deep hood, its two verdigris tails streaming back; in its dark a pair of optical lenses lit gold, and
 * under them a steel silencer over the mouth, its grille shut. The near fist holds a short blade in reverse, a line of
 * neon down its edge. A verdigris sash with 혼돈문's knot, the neon lit in its middle; wrapped shins. What must read:
 * the masked mouth, the one who makes no sound.
 */
export const ROWS: readonly string[] = [
  '........................................',
  '........................................',
  '.............iihhhii....................',
  '...........iHHHhhhhhi.........ggg.......',
  '..........HHHHhhhhhhhi....ggggvvvvg.....',
  '.........HHHHhhhhhhhhhi.ggvvvvvvwwvvg...',
  '........HHHHhhhhhhhhhhigvvvvwwww..wwvg..',
  '........HHHhhhhhhhhhhhiivvww........wvv.',
  '.......HHHhhhhhhhhhhhhiiwggvvg........w.',
  '.......iiiiiiiiihhhhhhiiggvvvvvvg.......',
  '........IeIIIeIIIhhhhhiivvww.wwvvv......',
  '........IeIIIeIIIhhhhhiiww......wvw.....',
  '........ttttttTTIhhhhiii................',
  '........tDtDtDTTIhhhhii.................',
  '.........DtDtDTDihhhii..................',
  '..........TTTDDiihiiii..................',
  '.............HHhhhhhhii.................',
  '.........HHHHhhhhhhhhhii................',
  '....KKvvHHHhhhhhhhhhhhiihii.............',
  '...KKKgvHhhhhhhhhhhhhiii.hiii...........',
  '...KKKvvhhhiiHhhhhhhhiii..iiKK..........',
  '..ttKK......Hhhhhhhhhii.....KK..........',
  '..tn.........hhhhhhhiii.................',
  '..tn........vvvggggvvvw.................',
  '.ttn........vnvvvvvvwww.................',
  '.tnn........wvwhhhhhiii.................',
  '.tn.........vHwhhhhhhiii................',
  '.tn.......HHHhhhhhhhhhiiii..............',
  '.n......HHHhhhhhhhhhhhhiiii.............',
  '........HHhhhhhh...hhhhhiiii............',
  '........HHhhhh.......hhhhiiii...........',
  '........vvvvvw.........hhhiiii..........',
  '........Hhhhhi...........hhiiii.........',
  '........Hhhhhi.............hiiii........',
  '........vvvvvw..............vvvw........',
  '........hhhhii..............iiiii.......',
  '.......KKKKKKK..............KKKKKK......',
  '......KKKKKKKK..............KKKKKKK.....',
];

export const PAL: Readonly<Record<string, string>> = {
  H: '#59617C', // ink cloth, lit
  h: '#3C4259', // ink cloth (먹)
  i: '#2A2E42', // ink cloth, shaded
  I: '#1A1C2B', // ink cloth, deepest
  g: '#3E8C6E', // verdigris, lit
  v: '#256A52', // verdigris (녹청)
  w: '#18473A', // verdigris, shaded
  n: '#41E0A8', // verdigris neon (녹청 네온)
  t: '#AAB2C0', // steel, lit
  T: '#6C7586', // steel
  D: '#3A404F', // steel, shaded
  K: '#16171F', // soles and gloves
  e: '#FFE07A', // the optical lenses (금박 눈빛)
};

/** The standing arm, cleared for the one that strikes. */
const CUT = [[1, 18, 7, 28]] as const;

/**
 * The blow: the reversed blade goes up over the shoulder, across and down, without a sound.
 */
export const BLOW: Blow = {
  windup: {
    cut: CUT,
    draw: [{
      x: 1,
      y: -5,
      rows: [
        '......t.....',
        '.....n......',
        '....nt......',
        '....nt......',
        '...ntt......',
        '...nt.......',
        '...nt.......',
        '..nt........',
        '..nt........',
        '.KKK........',
        '.KKK........',
        '.KKK........',
        'vvvvw.......',
        '..H.........',
        '.HHh........',
        'Hhhhh.......',
        '.hhhh.......',
        '.hhhhh......',
        '.hhhhh......',
        '..hhhhhh....',
        '..hhhhhhhh..',
        '..hhhhhhhhh.',
        '...hhhhhhhhh',
        '....hhhhhhhi',
        '......hhhhii',
        '.......hhii.',
      ],
    }],
  },
  swing: {
    cut: CUT,
    draw: [{
      x: -12,
      y: 10,
      rows: [
        'nn........................',
        '.nntt.....................',
        '..nnntt...................',
        '....nnntt.................',
        '......nnn..v.H............',
        '........KKKvHHhHHHHHHH....',
        '........KKKvhhhhhhhhHHHHh.',
        '........KKKvhhhhhhhhhhhhhh',
        '...........w.iihhhhhhhhhhi',
        '................iiiihhhhii',
        '....................iiiii.',
      ],
    }],
  },
  strike: {
    cut: CUT,
    draw: [{
      x: -11,
      y: 16,
      rows: [
        '....................HHHh.',
        '..................HHHHhhh',
        '................HHHHhhhhi',
        '...............HHhhhhhhii',
        '..............HHhhhhhiii.',
        '.............HHhhhiiii...',
        '............vhhhhiii.....',
        '...........vvhhiii.......',
        '........KKKvvhii.........',
        '........KKKwwi...........',
        '......tnKKK..............',
        '....ttnn.................',
        '..ttnn...................',
        '.tnn.....................',
        'nnn......................',
      ],
    }],
  },
};
