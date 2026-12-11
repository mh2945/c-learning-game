import { packColor } from '../fx/actor.ts';
import { STAGE_LAYOUT } from './choreography.ts';

// A training ground on a rooftop of the neon city at dusk (direction §12.4, from the user's concept sheet),
// two value steps darker than the sheet so the actors' ink outline and rim light lift them off it. The band
// they stand in (y 100-150) stays between #2E2942 and #362F41; everything bright (moon, signs, haze) is above
// it. The background's neon is the city's pink, the {C} sign's blue and the lanterns' amber only: never
// 혼돈문's verdigris or 마교's vermilion, so the factions' effects never blend into it.
const COLOR = {
  sky: packColor('#1C1A2C'),
  skyLow: packColor('#2A2742'),
  haze: packColor('#4A4978'),
  moon: packColor('#8E7FB0'),
  moonRim: packColor('#CDB8E0'),
  moonMark: packColor('#7A6C9C'),
  far: packColor('#3A3760'),
  farEdge: packColor('#6569AA'),
  farWindow: packColor('#8686C3'),
  near: packColor('#2E2942'),
  nearShade: packColor('#211A2A'),
  pink: packColor('#D56BC7'),
  pinkCore: packColor('#F499E6'),
  pinkBloom: packColor('#4E2A55'),
  signBoard: packColor('#24305E'),
  signFrame: packColor('#4D6CC1'),
  signGlyph: packColor('#ABE1F8'),
  banner: packColor('#573748'),
  bannerShade: packColor('#3E2031'),
  bannerGlyph: packColor('#AD8987'),
  roof: packColor('#29243C'),
  roofLit: packColor('#3D3550'),
  ridge: packColor('#6C5F8F'),
  pillar: packColor('#3A2A33'),
  lamp: packColor('#E6B05C'),
  lampCore: packColor('#FDE27A'),
  stone: packColor('#362F41'),
  stoneTop: packColor('#50485C'),
  stoneDark: packColor('#211A2A'),
  tile: packColor('#2E2A3C'),
  tileLit: packColor('#403A52'),
  joint: packColor('#1F1B2A'),
} as const;

/** The far towers as [left, width, top row]; none rises in front of the moon. */
const FAR_TOWERS = [
  [0, 14, 70], [12, 10, 58], [22, 18, 84], [38, 12, 60], [50, 16, 66], [64, 9, 44], [72, 20, 78],
  [90, 12, 28], [101, 15, 58], [116, 8, 40], [124, 22, 72], [146, 11, 24], [157, 16, 62], [166, 34, 22],
  [200, 12, 46], [211, 17, 68], [228, 10, 30], [237, 18, 74], [254, 12, 50], [265, 20, 82], [284, 10, 36],
  [293, 16, 64], [308, 12, 44],
] as const;

/** The near buildings as [left, width, top row]: a row of low roofs that hides the far city below y 100, and a few taller blocks. */
const NEAR_BLOCKS = [
  [0, 26, 99], [26, 30, 97], [56, 22, 100], [78, 34, 98], [112, 28, 100], [140, 26, 96], [166, 32, 99],
  [198, 24, 97], [222, 26, 100], [248, 40, 98], [288, 32, 97],
  [-4, 30, 88], [30, 22, 74], [88, 18, 88], [140, 22, 84], [198, 18, 92],
] as const;

/** The {C} sign's letters: a brace, a C and a brace, this game's own mark. */
const BRACE_C_ROWS = [
  '..##..#####..##..',
  '.#...##...##...#.',
  '.#...##........#.',
  '.#...##........#.',
  '.#...##........#.',
  '#....##.........#',
  '.#...##........#.',
  '.#...##........#.',
  '.#...##........#.',
  '.#...##...##...#.',
  '..##..#####..##..',
];

/** 武, 11 x 11, for the banner. */
const WU_ROWS = [
  '......#.#..',
  '.####.#..#.',
  '......#....',
  '###########',
  '......#....',
  '...#...#...',
  '...#...#...',
  '...###.#...',
  '.#.#....#..',
  '.#.#....#.#',
  '#######..##',
];

/** A pink neon strip, three cells wide: a tube down each side and short strokes between them. */
const PINK_ROWS = [
  'pPp', 'pcp', 'pcp', 'p.p', 'pcp', 'p.p', 'p.p', 'pcp', 'pcp', 'pcp', 'p.p', 'pcp', 'p.p', 'p.p',
  'pcp', 'pcp', 'p.p', 'pcp', 'pcp', 'pPp',
];

/** A paper lantern: dark caps and cord, amber paper, its core brightest. */
const LANTERN_ROWS = [
  '..s..',
  '.sss.',
  '.aaa.',
  'aaYaa',
  'aaYaa',
  'aaYaa',
  '.aaa.',
  '.sss.',
  '..a..',
];

/** A fixed hash of a cell, for windows that look scattered but are the same every time. */
function cellHash(x: number, y: number): number {
  return (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;
}

/**
 * The battle's background, width x height packed colours (pixelfx order): a dusk sky with a dim moon at the
 * upper left, far towers in the haze with a few pink neon strips and the {C} sign, a 武 banner on a steel
 * pole, a row of near roofs, the old tiled pavilion on the right of the roof with amber lanterns at its
 * eaves, a stone railing along the roof's edge with a lantern on its left post, and a tiled floor whose top
 * line is `STAGE_LAYOUT.groundY`. Fixed arithmetic, no randomness: the same picture every time. Paint it once.
 */
export function paintStage(width: number, height: number): Uint32Array {
  const ground = Math.min(STAGE_LAYOUT.groundY, height - 1);
  const pixels = new Uint32Array(width * height).fill(COLOR.sky);
  const put = (x: number, y: number, color: number): void => {
    if (x >= 0 && y >= 0 && x < width && y < height) pixels[y * width + x] = color;
  };
  const fill = (x: number, y: number, w: number, h: number, color: number): void => {
    const x0 = Math.max(0, x);
    const x1 = Math.min(width, x + w);
    if (x1 <= x0) return;
    for (let j = Math.max(0, y); j < Math.min(height, y + h); j++) pixels.fill(color, j * width + x0, j * width + x1);
  };
  /** Code pixel rows at (x, y); a cell whose character has no colour in `keys` is left as it is. */
  const stamp = (rows: readonly string[], x: number, y: number, keys: Readonly<Record<string, number>>): void => {
    rows.forEach((row, j) => {
      [...row].forEach((cell, i) => {
        const color = keys[cell];
        if (color !== undefined) put(x + i, y + j, color);
      });
    });
  };
  /** Additive light: `rgb` times `strength`, in two hard steps and a dithered outer ring, never on the floor's top line. */
  const glow = (cx: number, cy: number, radius: number, rgb: readonly [number, number, number], strength: number): void => {
    for (let y = cy - radius; y <= cy + radius; y++) {
      for (let x = cx - radius; x <= cx + radius; x++) {
        if (x < 0 || y < 0 || x >= width || y >= height || y === ground) continue;
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d >= 1 || (d >= 0.7 && (x + y) % 2 === 1)) continue;
        const k = strength * (d < 0.35 ? 1 : 0.5);
        const c = pixels[y * width + x] ?? COLOR.sky;
        const add = (shift: number, v: number): number => Math.min(255, ((c >>> shift) & 255) + Math.round(v * k));
        pixels[y * width + x] = ((255 << 24) | (add(16, rgb[2]) << 16) | (add(8, rgb[1]) << 8) | add(0, rgb[0])) >>> 0;
      }
    }
  };

  // The sky: dusk overhead, lower and lighter towards the city, and the haze the far towers stand in. Each
  // step is dithered.
  const band = (from: number, to: number, color: number): void => {
    fill(0, from + 4, width, to - from - 4, color);
    for (let y = from; y < from + 4; y++) for (let x = y % 2; x < width; x += 2) put(x, y, color);
  };
  band(52, ground, COLOR.skyLow);
  band(90, ground, COLOR.haze);

  // The moon, dim, at the upper left (the key light's side): its lit rim on the upper left, a few marks, and
  // the faintest glow.
  const moon = { x: 40, y: 37, r: 12 };
  glow(moon.x, moon.y, 22, [0xcd, 0xb8, 0xe0], 0.05);
  for (let y = moon.y - moon.r; y <= moon.y + moon.r; y++) {
    for (let x = moon.x - moon.r; x <= moon.x + moon.r; x++) {
      const dx = x + 0.5 - moon.x;
      const dy = y + 0.5 - moon.y;
      const d = Math.hypot(dx, dy);
      if (d > moon.r) continue;
      const rim = d > moon.r - 1.5 && dx + dy < -4;
      const mark = Math.hypot(dx - 3, dy - 1) < 2.6 || Math.hypot(dx + 3, dy - 5) < 1.8;
      put(x, y, rim ? COLOR.moonRim : mark ? COLOR.moonMark : COLOR.moon);
    }
  }

  // The far towers: a crown on the wide ones, a mast on a few thin ones, a lit edge along the top that turns
  // down the left corner, and a window lit here and there.
  for (const [x, w, top] of FAR_TOWERS) {
    const crown = w >= 14;
    fill(x, top, w, ground - top, COLOR.far);
    if (crown) fill(x + 3, top - 4, w - 6, 4, COLOR.far);
    if (crown) fill(x + 3, top - 4, w - 6, 1, COLOR.farEdge);
    if (w <= 10 && top < 50) fill(x + Math.floor(w / 2), top - 8, 1, 8, COLOR.far);
    fill(x, top, w, 1, COLOR.farEdge);
    fill(x, top, 1, 6, COLOR.farEdge);
    for (let wy = top + 4; wy < 96; wy += 4) {
      for (let wx = x + 2; wx < x + w - 1; wx += 3) {
        if (cellHash(wx, wy) < 12) put(wx, wy, COLOR.farWindow);
      }
    }
  }

  // Pink neon strips on three towers, a dark bloom round each.
  for (const [x, y] of [
    [118, 46],
    [231, 38],
    [287, 42],
  ] as const) {
    fill(x - 1, y - 1, 5, PINK_ROWS.length + 2, COLOR.pinkBloom);
    stamp(PINK_ROWS, x, y, { p: COLOR.pink, P: COLOR.pinkCore, c: COLOR.pinkCore, '.': COLOR.pinkBloom });
  }

  // The {C} sign, nearly square, high on the tower right of centre.
  const sign = { x: 172, y: 31, w: 27, h: 23 };
  fill(sign.x, sign.y, sign.w, sign.h, COLOR.signFrame);
  fill(sign.x + 1, sign.y + 1, sign.w - 2, sign.h - 2, COLOR.signBoard);
  stamp(BRACE_C_ROWS, sign.x + 5, sign.y + 6, { '#': COLOR.signGlyph });

  // The near roofs: a lighter top edge, the right side shaded, a few dark windows.
  for (const [x, w, top] of NEAR_BLOCKS) {
    fill(x, top, w, ground - top, COLOR.near);
    fill(x + w - 2, top, 2, ground - top, COLOR.nearShade);
    fill(x, top, w - 2, 1, COLOR.stone);
    for (let wy = top + 4; wy < ground; wy += 5) {
      for (let wx = x + 3; wx < x + w - 3; wx += 4) {
        if (cellHash(wx + 5, wy + 11) < 90) fill(wx, wy, 2, 2, COLOR.nearShade);
      }
    }
  }
  // What stands on their roofs: two masts, a water tank, two cooling boxes.
  for (const [x, top] of [
    [44, 74],
    [203, 92],
  ] as const) {
    fill(x, top - 10, 1, 10, COLOR.near);
    fill(x - 2, top - 8, 5, 1, COLOR.near);
  }
  fill(92, 83, 7, 4, COLOR.near);
  put(93, 87, COLOR.near);
  put(97, 87, COLOR.near);
  fill(144, 82, 4, 2, COLOR.near);
  fill(150, 82, 4, 2, COLOR.near);

  // The 武 banner, hung from a steel pole's arm on the left.
  fill(62, 22, 2, ground - 22, COLOR.stoneDark);
  fill(62, 22, 25, 2, COLOR.stoneDark);
  fill(62, 22, 25, 1, COLOR.stoneTop);
  const flag = { x: 66, y: 25, w: 19, h: 28 };
  fill(flag.x, flag.y, flag.w, flag.h, COLOR.banner);
  fill(flag.x, flag.y, flag.w, 2, COLOR.bannerShade);
  fill(flag.x + flag.w - 2, flag.y, 2, flag.h, COLOR.bannerShade);
  for (let x = flag.x; x < flag.x + flag.w; x += 2) put(x, flag.y + flag.h, COLOR.bannerShade);
  put(flag.x + 2, flag.y - 1, COLOR.stoneDark);
  put(flag.x + flag.w - 3, flag.y - 1, COLOR.stoneDark);
  stamp(WU_ROWS, flag.x + 4, flag.y + 7, { '#': COLOR.bannerGlyph });

  // The pavilion on the right of the roof: a stone base, its shadowed inside, three dark pillars under a
  // beam, and a tiled roof whose eaves sweep up at both corners. Only the moonlit left slope is lit, and the
  // ridge carries one bright line.
  const mid = 283;
  fill(250, 101, 69, 41, COLOR.stoneDark);
  fill(249, 142, 70, ground - 142, COLOR.stone);
  fill(249, 142, 70, 1, COLOR.stoneTop);
  for (let x = 257; x < 318; x += 13) fill(x, 144, 1, ground - 144, COLOR.stoneDark);
  for (const px of [256, 282, 308]) {
    fill(px, 104, 3, 38, COLOR.pillar);
    fill(px - 1, 99, 5, 2, COLOR.stoneDark);
  }
  fill(252, 101, 63, 3, COLOR.stoneDark);
  const eave = (x: number): number => 101 - Math.round(13 * Math.min(1, Math.abs(x - mid) / 45) ** 2.6);
  for (let x = mid - 45; x <= mid + 45; x++) {
    const bottom = eave(x);
    const s = Math.max(0, Math.abs(x - mid) - 14) / 31;
    const top = Math.round(77 + (bottom - 3 - 77) * Math.sin((s * Math.PI) / 2));
    const face = x < mid - 14 ? COLOR.roofLit : COLOR.roof;
    fill(x, top, 1, bottom - 3 - top, face);
    if (x % 3 === 0) fill(x, top + 1, 1, bottom - 4 - top, face === COLOR.roofLit ? COLOR.roof : COLOR.stoneDark);
    put(x, top, x < mid ? COLOR.roofLit : COLOR.roof);
    fill(x, bottom - 3, 1, 3, COLOR.stoneDark);
    if (x % 3 === 1) put(x, bottom - 2, x < mid ? COLOR.roofLit : COLOR.roof);
    put(x, bottom, COLOR.stoneDark);
  }
  fill(mid - 16, 73, 33, 4, COLOR.roof);
  fill(mid - 16, 73, 33, 1, COLOR.ridge);
  for (const side of [-1, 1]) {
    fill(mid + side * 17 - 1, 70, 3, 6, COLOR.roof);
    put(mid + side * 17 - side, 70, COLOR.ridge);
  }

  // The floor: rows of tiles with staggered joints, then its lit top line, where the feet stand.
  fill(0, ground, width, height - ground, COLOR.tile);
  let rowTop = ground + 1;
  for (const [h, step, offset] of [
    [6, 24, 0],
    [7, 28, 12],
    [8, 32, 5],
    [9, 36, 20],
  ] as const) {
    for (let x = offset; x < width; x += step) fill(x, rowTop, 1, h - 1, COLOR.joint);
    fill(0, rowTop + h - 1, width, 1, COLOR.joint);
    rowTop += h;
  }
  fill(0, ground, width, 1, COLOR.tileLit);

  // The stone railing along the roof's edge, up to the pavilion's base: posts with caps, a top rail and a
  // low rail.
  const railEnd = 248;
  fill(0, 136, railEnd, 3, COLOR.stone);
  fill(0, 136, railEnd, 1, COLOR.stoneTop);
  fill(0, 145, railEnd, 2, COLOR.stone);
  fill(0, 145, railEnd, 1, COLOR.stoneTop);
  for (let x = 2; x < railEnd; x += 24) {
    fill(x, 133, 4, ground - 133, COLOR.stoneDark);
    fill(x, 133, 4, 1, COLOR.stoneTop);
  }

  // The lanterns, amber paper: one on a taller post at the railing's left end, two at the pavilion's eaves.
  // Their light is added very faintly.
  const amber = [0xe6, 0xb0, 0x5c] as const;
  const lantern = { s: COLOR.stoneDark, a: COLOR.lamp, Y: COLOR.lampCore };
  glow(20, 119, 12, amber, 0.12);
  glow(250, 108, 10, amber, 0.12);
  glow(315, 108, 10, amber, 0.12);
  fill(18, 124, 5, ground - 124, COLOR.stoneDark);
  fill(18, 124, 5, 1, COLOR.stoneTop);
  stamp(LANTERN_ROWS, 18, 115, lantern);
  for (const x of [250, 315]) {
    fill(x, eave(x) + 1, 1, 104 - eave(x) - 1, COLOR.stoneDark);
    stamp(LANTERN_ROWS, x - 2, 103, lantern);
  }

  return pixels;
}
