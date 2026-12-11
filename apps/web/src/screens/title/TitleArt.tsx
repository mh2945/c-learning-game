import { useEffect, useRef } from 'react';

const WIDTH = 128;
const HEIGHT = 80;

// The picture's colours are the design tokens, read from the page so the stylesheet stays their only source.
const PALETTE = {
  plate: '--plate',
  plate2: '--plate-2',
  plateLine: '--plate-line',
  inkSoft: '--ink-soft',
  ink: '--ink',
  inkDeep: '--ink-deep',
  brass: '--brass',
  gold: '--gold',
  paper: '--paper',
  paperHi: '--paper-hi',
  paperDeep: '--paper-deep',
} as const;

// The only four colours that are not tokens (direction §12.5), values from the user's concept sheet.
const C_CORE = '#FFFAD6'; // the core of the glowing C
const SPINE_LIGHT = '#477AB1'; // the light in the spine's grooves
const CITY = '#2A2742'; // the far city in the dark behind the book
const PINK_NEON = '#D56BC7'; // the one strip of pink neon in it

type Palette = Record<keyof typeof PALETTE, string>;

function readPalette(el: Element): Palette {
  const style = getComputedStyle(el);
  const entries = Object.entries(PALETTE).map(([key, token]) => [key, style.getPropertyValue(token).trim()]);
  return Object.fromEntries(entries) as Palette;
}

/** The far city along the top third: [left, width, top row]. */
const SKYLINE = [
  [0, 9, 14], [9, 6, 9], [15, 11, 17], [26, 7, 6], [33, 12, 15], [45, 8, 11], [53, 14, 19], [67, 6, 8],
  [73, 10, 16], [83, 13, 12], [96, 7, 18], [103, 10, 7], [113, 6, 15], [119, 9, 10],
] as const;

/** The slip's ink: a C, then short strokes that stand for the rest of the title. */
const SLIP_INK_ROWS = [
  '.###.',
  '#...#',
  '#....',
  '#....',
  '#...#',
  '.###.',
  '.....',
  '.....',
  '##.#.',
  '...#.',
  '.....',
  '.###.',
  '.....',
  '.....',
  '#..#.',
  '##.#.',
  '.....',
  '.....',
  '.###.',
  '...#.',
  '.....',
  '#.##.',
  '#....',
];

/** The cells of a C: an oval ring `w`×`h` with a `stroke`-wide wall, open on the right; `outer` marks the outer half of the wall. */
function letterC(w: number, h: number, stroke: number): { x: number; y: number; outer: boolean }[] {
  const cells: { x: number; y: number; outer: boolean }[] = [];
  const rx = w / 2;
  const ry = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - rx;
      const dy = y + 0.5 - ry;
      const outside = (dx / rx) ** 2 + (dy / ry) ** 2 > 1;
      const hole = (dx / (rx - stroke)) ** 2 + (dy / (ry - stroke)) ** 2 <= 1;
      const mouth = dx > 1 && Math.abs(dy) < h * 0.2;
      if (outside || hole || mouth) continue;
      const middle = (dx / (rx - stroke / 2)) ** 2 + (dy / (ry - stroke / 2)) ** 2 > 1;
      cells.push({ x, y, outer: middle });
    }
  }
  return cells;
}

/**
 * The closed C manual laid at a slant on a dark board (direction §12.5): the spine on the left with three
 * brass bands and the blue light in its grooves, the cover rising to the upper right with brass corners, the
 * glowing gold C at its upper left and the title slip at its right, the pages showing below and to the right,
 * and a dark tassel. Behind it, the far city and one strip of pink neon. Lit from the upper left.
 */
function draw(ctx: CanvasRenderingContext2D, c: Palette): void {
  const rect = (x: number, y: number, w: number, h: number, colour: string): void => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // The board, the far city in its top third with the pink neon, and the board's far edge.
  rect(0, 0, WIDTH, HEIGHT, c.plate);
  for (const [x, w, top] of SKYLINE) rect(x, top, w, 27 - top, CITY);
  rect(108, 9, 1, 10, PINK_NEON);
  rect(0, 27, WIDTH, 1, c.plate2);

  // The book in cover space: (i, j) from the cover's top-left corner, the cover rising to the right.
  const W = 50;
  const H = 54;
  const x0 = 44;
  const y0 = 15;
  const rise = (i: number): number => Math.floor((i * 6) / W);
  const cell = (i: number, j: number, colour: string): void => rect(x0 + i, y0 + j - rise(i), 1, 1, colour);
  const area = (i0: number, j0: number, w: number, h: number, colour: string): void => {
    for (let i = i0; i < i0 + w; i++) rect(x0 + i, y0 + j0 - rise(i), 1, h, colour);
  };

  // Its shadow on the board, then what shows below and to the right of the cover's outline: two lines of
  // pages, the back board and its outline.
  const DEPTH = 4;
  area(DEPTH, DEPTH + 2, W + 2, H + 1, c.inkDeep);
  area(1, 1, W + DEPTH, H + DEPTH, c.ink);
  const pageLines = [c.paper, c.paperDeep, c.plate2];
  for (let i = 1; i < W + DEPTH - 1; i++) {
    for (let j = 1; j < H + DEPTH - 1; j++) {
      const beyond = Math.max(i - W, j - H);
      const colour = pageLines[beyond - 1];
      if (colour !== undefined) cell(i, j, colour);
    }
  }

  // The cover: an ink outline, the face, a raised rim lit along the top and the left and shaded along the
  // bottom and the right.
  area(-1, -1, W + 2, H + 2, c.ink);
  area(0, 0, W, H, c.plateLine);
  area(0, 0, W, 1, c.inkSoft);
  area(0, 0, 1, H, c.inkSoft);
  area(0, H - 1, W, 1, c.plate2);
  area(W - 1, 0, 1, H, c.plate2);
  area(2, 2, W - 4, 1, c.plate2);
  area(2, 2, 1, H - 4, c.plate2);
  area(2, H - 3, W - 4, 1, c.inkSoft);
  area(W - 3, 2, 1, H - 4, c.inkSoft);

  // The rounded spine on the left: lit on its upper left, a groove of light between the bands.
  // Each section between the bands bulges, its outer column a cell shorter at both ends.
  const spine = [c.ink, c.plateLine, c.inkSoft, c.inkSoft, c.plateLine, c.plateLine, c.plate2, c.ink];
  const bands = [4, 23, 42];
  const sections = [
    [1, 4],
    [8, 23],
    [27, 42],
    [46, H - 1],
  ] as const;
  for (const [from, to] of sections) {
    spine.forEach((colour, k) => {
      const inset = k === 0 ? 1 : 0;
      area(k - 8, from + inset, 1, to - from - 2 * inset, colour);
    });
    if (to - from > 8) area(-4, from + 3, 1, to - from - 6, SPINE_LIGHT);
  }
  for (const top of bands) {
    area(-8, top, 13, 1, c.gold);
    area(-8, top + 1, 13, 2, c.brass);
    area(-8, top + 3, 13, 1, c.ink);
    area(5, top, 1, 4, c.ink);
  }

  // Brass corners, their lit edges in gold leaf.
  for (const [ci, cj] of [
    [0, 0],
    [W - 5, 0],
    [0, H - 5],
    [W - 5, H - 5],
  ] as const) {
    const right = ci > 0;
    const bottom = cj > 0;
    area(ci, bottom ? H - 2 : 0, 5, 2, c.brass);
    area(right ? W - 2 : 0, cj, 2, 5, c.brass);
    if (!bottom) area(ci, 0, 5, 1, c.gold);
    if (!right) area(0, cj, 1, 5, c.gold);
  }

  // The gold C, the picture's one focus: a faint glow, the gold edge and the bright core.
  const letter = letterC(12, 14, 2);
  const ci = 9;
  const cj = 8;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.14;
  for (const { x, y } of letter) area(ci + x - 1, cj + y - 1, 3, 3, c.gold);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const { x, y, outer } of letter) cell(ci + x, cj + y, outer ? c.gold : C_CORE);

  // The title slip, right of centre: a C in ink and short strokes under it.
  const si = 32;
  const sj = 11;
  area(si, sj, 12, 32, c.paperHi);
  area(si + 11, sj, 1, 32, c.paperDeep);
  area(si, sj + 31, 12, 1, c.paperDeep);
  SLIP_INK_ROWS.forEach((row, j) => {
    [...row].forEach((ink, i) => {
      if (ink === '#') cell(si + 3 + i, sj + 3 + j, c.ink);
    });
  });

  // The tassel hanging from the top of the spine: a cord, one brass bead, and the fringe.
  for (const [x, y] of [
    [-6, 1],
    [-7, 0],
    [-8, 0],
    [-9, 1],
    [-10, 2],
    [-11, 3],
    [-11, 4],
    [-12, 5],
    [-12, 6],
    [-12, 7],
    [-13, 8],
    [-13, 9],
  ] as const) {
    rect(x0 + x, y0 + y, 1, 1, c.plateLine);
  }
  rect(x0 - 13, y0 + 10, 1, 1, c.brass);
  rect(x0 - 14, y0 + 11, 3, 1, c.plateLine);
  rect(x0 - 15, y0 + 12, 5, 6, c.plateLine);
  rect(x0 - 15, y0 + 12, 1, 6, c.inkSoft);
  for (let x = x0 - 15; x < x0 - 10; x += 2) rect(x, y0 + 18, 1, 1, c.plateLine);
}

/** The title picture, drawn once when it mounts. */
export function TitleArt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas == null || ctx == null) return;
    draw(ctx, readPalette(canvas));
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="title-art"
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label="네온 도시의 어둠 앞에 비스듬히 놓인 C언어 비급서 한 권. 놋쇠 모서리를 댄 짙은 표지에서 금빛 C 글자가 빛납니다."
    />
  );
}
