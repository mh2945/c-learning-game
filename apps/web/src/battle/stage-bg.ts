import { bloom } from './bloom.ts';
import { STAGE_LAYOUT } from './choreography.ts';
import { createBrush, dither, mix, rgb, scatter, type Brush, type Rgb } from './stage-brush.ts';
import { BIG_LETTERS, BOOKSHOP_ROWS, BRACE_C_ROWS, LANTERN_ROWS, SMALL_LETTERS, WU_ROWS } from './stage-signs.ts';

// A rooftop training ground in the neon city at night (direction §13, from the user's concept sheet): a big
// moon, towers in the haze, a street of tiled houses with shop signs, and a wet stone roof the fighters stand
// on. Signs and bright windows stay clear of the fighters' heads, and a violet mist lies behind both, so
// dark clothes lift off the dark street. The city's neon is pink, blue, violet and amber only: never 혼돈문's
// verdigris or 마교's vermilion, so the factions' effects never blend into it.

const { width: W, height: H, groundY: GROUND, heroX, bossX } = STAGE_LAYOUT;

const C = {
  star: rgb('#6A5FA8'),
  starHot: rgb('#CFC4FF'),
  moonLit: rgb('#F3CDEA'),
  moon: rgb('#DBA6DC'),
  moonShade: rgb('#B27FCA'),
  moonMark: rgb('#8F63B4'),
  cloud: rgb('#3A2A6A'),
  far: rgb('#2F2763'),
  farLit: rgb('#4A3F8C'),
  farWindow: rgb('#6F62B8'),
  farHaze: rgb('#7A3F8A'),
  wall: rgb('#221B48'),
  wallLit: rgb('#3B3170'),
  wallDark: rgb('#181238'),
  warm: rgb('#FFC36A'),
  warmDim: rgb('#8A5A52'),
  cool: rgb('#6FC8FF'),
  coolDim: rgb('#3A5A96'),
  near: rgb('#130F2A'),
  nearLit: rgb('#2C2452'),
  roof: rgb('#2B2452'),
  roofDark: rgb('#1B1538'),
  ridge: rgb('#7468B4'),
  pink: rgb('#FF6FCF'),
  pinkHot: rgb('#FFD0F2'),
  blue: rgb('#4FA8FF'),
  blueDeep: rgb('#2F6FD0'),
  blueHot: rgb('#D6F0FF'),
  violet: rgb('#A77BFF'),
  violetHot: rgb('#E8D8FF'),
  amber: rgb('#FFB14E'),
  amberDeep: rgb('#E0762E'),
  amberHot: rgb('#FFF0C0'),
  streetHaze: rgb('#5A3478'),
  mist: rgb('#63408C'),
  mistLit: rgb('#7A5AA6'),
  stone: rgb('#3A3160'),
  stoneLit: rgb('#6A5F9C'),
  stoneDark: rgb('#1A1534'),
  tile: rgb('#241D42'),
  tileDark: rgb('#1E1838'),
  joint: rgb('#120E26'),
  wood: rgb('#3A1F38'),
  woodLit: rgb('#6E3A52'),
  paper: rgb('#5A2C3C'),
  paperLit: rgb('#C8743C'),
  cloth: rgb('#7A2848'),
  clothLit: rgb('#A84260'),
  clothDark: rgb('#4A1834'),
  glyph: rgb('#F2D2B0'),
} as const;

/** A painted stage: what is there, and the light that spreads from it (laid over it, `screen`). */
export interface StagePicture {
  pixels: Uint32Array;
  glow: Uint32Array;
}

/** The night sky from the top down, as [row, colour]. */
const SKY: readonly (readonly [number, Rgb])[] = [
  [0, rgb('#0D0B22')],
  [34, rgb('#17133A')],
  [64, rgb('#291D57')],
  [92, rgb('#47296F')],
  [116, rgb('#6B3A80')],
  [GROUND, rgb('#8A4A86')],
];
const SKY_STEP = 7;

function paintSky(b: Brush): void {
  for (let y = 0; y < GROUND; y++) {
    for (let x = 0; x < W; x++) {
      const row = Math.min(GROUND - 1, Math.floor((y + dither(x, y) * SKY_STEP) / SKY_STEP) * SKY_STEP);
      const next = SKY.findIndex(([from]) => from > row);
      const [from, above] = SKY[next - 1] ?? [0, C.far];
      const [to, below] = SKY[next] ?? [GROUND, above];
      b.set(x, y, mix(above, below, (row - from) / (to - from)));
    }
  }
  const random = scatter(7);
  for (let n = 0; n < 46; n++) {
    const x = random() * W;
    const y = random() * 52;
    b.set(x, y, random() < 0.2 ? C.starHot : C.star);
  }
}

const MOON = { x: 251, y: 42, r: 27 } as const;
/** The moon's dark seas, from its middle, as [x, y, radius]. */
const SEAS = [[-8, -6, 6], [7, 4, 8], [-5, 12, 5], [13, -10, 4], [-16, 5, 3]] as const;
/** Thin clouds as [middle, row, length, how solid]. */
const CLOUDS = [[236, 50, 58, 0.5], [272, 34, 44, 0.4], [60, 30, 80, 0.35], [130, 18, 60, 0.3], [250, 60, 70, 0.55]] as const;

function paintMoon(b: Brush): void {
  const { r } = MOON;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (Math.hypot(x + 0.5, y + 0.5) > r) continue;
      const shade = (x * 0.6 + y * 0.8) / r + (dither(x, y) - 0.5) * 0.35;
      const face = shade < -0.35 ? C.moonLit : shade < 0.2 ? C.moon : C.moonShade;
      const sea = SEAS.some(([sx, sy, sr]) => Math.hypot(x - sx, (y - sy) * 1.15) < sr);
      b.lit(MOON.x + x, MOON.y + y, sea ? mix(face, C.moonMark, 0.45) : face, 0.22);
    }
  }
  for (const [cx, cy, length, k] of CLOUDS) {
    for (let i = -length / 2; i < length / 2; i++) {
      const thick = Math.round((1 - Math.abs(i) / (length / 2)) * 2.4 + Math.sin(i * 0.5) * 0.7);
      for (let j = 0; j < thick; j++) b.set(cx + i, cy + j, C.cloud, k);
    }
  }
}

/** Haze over the rows from `from` to `to`, `k0` solid at the top and `k1` at the bottom, in dithered steps. */
function haze(b: Brush, from: number, to: number, c: Rgb, k0: number, k1: number): void {
  for (let y = from; y < to; y++) {
    const k = k0 + (k1 - k0) * ((y - from) / (to - from));
    for (let x = 0; x < W; x++) b.set(x, y, c, Math.floor(k * 8 + dither(x, y)) / 8);
  }
}

function paintTowers(b: Brush): void {
  const random = scatter(21);
  for (let x = -4; x < W; ) {
    const w = 7 + Math.floor(random() * 12);
    // Lower in front of the moon.
    const top = 34 + Math.floor(random() ** 1.5 * 52) + (Math.abs(x - MOON.x) < 34 ? 26 : 0);
    b.rect(x, top, w, GROUND - top, C.far);
    b.rect(x, top, w, 1, C.farLit);
    b.rect(x, top, 1, 60, C.farLit);
    if (w > 11) {
      b.rect(x + 2, top - 4, w - 5, 4, C.far);
      b.rect(x + 2, top - 4, w - 5, 1, C.farLit);
    }
    if (random() < 0.45) {
      const mast = x + Math.floor(w / 2);
      b.rect(mast, top - 12, 1, 12, C.far);
      b.lit(mast, top - 12, C.pink, 0.8);
    }
    const dense = random() < 0.4;
    for (let wy = top + 3; wy < 120; wy += dense ? 2 : 3) {
      for (let wx = x + 2; wx < x + w - 1; wx += dense ? 1 : 2) {
        if (random() >= (dense ? 0.55 : 0.4)) continue;
        const kind = random();
        if (kind < 0.1) b.lit(wx, wy, kind < 0.06 ? C.cool : C.pink, 0.35);
        else b.set(wx, wy, C.farWindow, 0.6);
      }
    }
    x += w - 1;
  }
}

interface RoofLook {
  tile: Rgb;
  groove: Rgb;
  ridge: Rgb;
}
const CITY_ROOF: RoofLook = { tile: C.roof, groove: C.roofDark, ridge: C.ridge };
const NEAR_ROOF: RoofLook = { tile: mix(C.near, C.roofDark, 0.5), groove: C.near, ridge: mix(C.ridge, C.near, 0.45) };

/** A tiled roof `half` cells to each side of `cx`, `h` tall from `y`, its eaves swept up by `sweep`. */
function paintRoof(b: Brush, cx: number, y: number, half: number, h: number, look: RoofLook, sweep: number): void {
  for (let i = -half; i <= half; i++) {
    const out = Math.abs(i) / half;
    const eave = y + h - Math.round(sweep * out ** 3);
    const top = Math.round(y + (eave - 2 - y) * Math.sin((Math.max(0, (out - 0.35) / 0.65) * Math.PI) / 2));
    const groove = (i + 300) % 3;
    for (let j = top; j < eave; j++) b.set(cx + i, j, groove === 0 ? look.groove : look.tile);
    b.set(cx + i, top, i < 0 ? look.ridge : mix(look.ridge, look.tile, 0.5));
    b.set(cx + i, eave, C.wallDark);
    if (groove === 1) b.set(cx + i, eave - 1, mix(look.ridge, look.tile, 0.55));
  }
}

/** The street's houses as [left, width, top row, tiled roof], the back row first. */
const HOUSES = [
  [-8, 34, 72, true], [112, 26, 58, false], [60, 30, 66, true], [186, 30, 70, false], [26, 36, 90, true], [88, 28, 88, true],
  [136, 34, 78, true], [168, 24, 94, true], [206, 34, 88, true], [236, 30, 80, true], [264, 60, 74, false],
] as const;
const FLOOR_H = 9;

/** One window of a house: lit, dim, a cooling box on the sill, or dark. */
function paintWindow(b: Brush, x: number, y: number, kind: number, warm: boolean): void {
  const dim = warm ? C.warmDim : C.coolDim;
  b.rect(x, y, 4, 5, C.wallDark);
  if (kind < 0.42) {
    b.litRect(x, y, 4, 4, warm ? C.warm : C.cool, 0.5);
    b.rect(x + 1, y, 1, 4, dim);
    b.rect(x, y + 2, 4, 1, dim, 0.6);
  } else if (kind < 0.6) b.rect(x, y, 4, 4, dim, 0.7);
  else if (kind < 0.72) {
    b.rect(x, y + 2, 5, 3, C.wallLit);
    b.set(x + 1, y + 3, C.wallDark);
    b.set(x + 3, y + 3, C.wallDark);
  }
}

function paintStreet(b: Brush): void {
  const random = scatter(90);
  for (const [x, w, top, tiled] of HOUSES) {
    b.rect(x, top, w, GROUND - top, C.wall);
    b.rect(x, top, 1, GROUND - top, C.wallLit);
    b.rect(x + w - 2, top, 2, GROUND - top, C.wallDark);
    for (let y = top + 4; y < 126; y += FLOOR_H) {
      b.rect(x, y + 7, w, 1, C.wallDark);
      b.rect(x + 1, y + 6, w - 3, 1, C.wallLit, 0.6);
      const warm = random() < 0.6;
      if (random() < 0.25) {
        // A row of paper screens, lit from inside.
        for (let i = x + 3; i < x + w - 4; i++) {
          if (i % 4 !== 0) {
            if (random() < 0.85) b.lit(i, y + 2, warm ? C.warm : C.cool, 0.45);
            else b.set(i, y + 2, C.warmDim);
          }
          b.set(i, y + 3, warm ? C.warmDim : C.coolDim);
        }
      } else for (let i = x + 3; i < x + w - 6; i += 6) paintWindow(b, i, y, random(), warm);
    }
    if (random() < 0.7) b.rect(x + 2 + Math.floor(random() * (w - 6)), top + 2, 1, 70, C.wallLit, 0.7); // a pipe
    if (tiled) paintRoof(b, x + Math.floor(w / 2), top - 9, Math.floor(w / 2) + 5, 10, CITY_ROOF, 5);
    else {
      b.rect(x - 1, top - 1, w + 2, 2, C.wallLit);
      b.rect(x + 4, top - 6, 6, 5, C.wallDark);
      b.rect(x + 4, top - 6, 6, 1, C.wallLit);
      b.rect(x + w - 7, top - 14, 1, 13, C.wall);
      b.rect(x + w - 9, top - 11, 5, 1, C.wall);
      b.rect(x + w - 8, top - 8, 3, 1, C.wall);
    }
  }
}

/** Cables between the houses as [x, y, x, y, sag]. */
const CABLES = [[0, 58, 84, 62, 9], [84, 62, 150, 50, 10], [150, 52, 236, 66, 12], [40, 80, 120, 72, 8], [196, 62, 320, 50, 12]] as const;

function paintCables(b: Brush): void {
  for (const [x0, y0, x1, y1, sag] of CABLES) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0);
      b.set(x, Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), C.near);
    }
  }
}

/** A neon board: a frame in `c` round a dark plate. */
function paintBoard(b: Brush, x: number, y: number, w: number, h: number, c: Rgb): void {
  b.litRect(x, y, w, h, c, 0.8);
  b.rect(x + 1, y + 1, w - 2, h - 2, mix(c, C.wallDark, 0.83));
}

const { 객, 잔 } = BIG_LETTERS;
const { 대, 장, 간, 약, 방, 만, 두, 찻, 집, 배, 열 } = SMALL_LETTERS;
/** The hanging signs: letters from the top down. None hangs behind a fighter's head. */
const HANGING: readonly { x: number; y: number; letters: readonly (readonly string[])[]; frame: Rgb; hot: Rgb }[] = [
  { x: 114, y: 64, letters: [객, 잔], frame: C.pink, hot: C.pinkHot },
  { x: 30, y: 96, letters: [약, 방], frame: C.violet, hot: C.violetHot },
  { x: 187, y: 86, letters: [찻, 집], frame: C.amber, hot: C.amberHot },
  { x: 4, y: 76, letters: [대, 장, 간], frame: C.amber, hot: C.amberHot },
  { x: 60, y: 82, letters: [만, 두], frame: C.pink, hot: C.pinkHot },
  { x: 214, y: 72, letters: [배, 열], frame: C.violet, hot: C.violetHot },
];

function paintSigns(b: Brush): void {
  for (const { x, y, letters, frame, hot } of HANGING) {
    const lw = Math.max(...letters.map((rows) => rows[0]?.length ?? 0));
    const lh = Math.max(...letters.map((rows) => rows.length));
    const h = letters.length * (lh + 2) + 3;
    paintBoard(b, x, y, lw + 4, h, frame);
    letters.forEach((rows, n) => {
      const left = x + 2 + Math.floor((lw - (rows[0]?.length ?? 0)) / 2);
      b.letters(rows, left, y + 2 + n * (lh + 2) + Math.floor((lh - rows.length) / 2), hot, 0.9);
    });
    b.rect(x - 2, y + 4, 2, 1, C.wallLit);
    b.rect(x - 2, y + h - 6, 2, 1, C.wallLit);
  }
  paintBoard(b, 139, 88, (BOOKSHOP_ROWS[0]?.length ?? 0) + 6, BOOKSHOP_ROWS.length + 4, C.blue);
  b.letters(BOOKSHOP_ROWS, 142, 90, C.blueHot, 0.9);
}

/** The {C} hologram over the middle roofs: a ring, a broken inner ring, scan lines and the beam it stands on. */
function paintHologram(b: Brush): void {
  const at = { x: 168, y: 44 } as const;
  for (let y = -19; y <= 19; y++) {
    for (let x = -19; x <= 19; x++) {
      const d = Math.hypot(x, y);
      const dash = ((Math.atan2(y, x) * 4) / Math.PI + 16) % 1 < 0.62;
      if (d > 17.6 && d < 18.8) b.lit(at.x + x, at.y + y, C.blue, 0.9);
      else if (d > 14.4 && d < 15.2 && dash) b.lit(at.x + x, at.y + y, C.blueDeep, 0.6);
      else if (d < 17.6) b.set(at.x + x, at.y + y, C.blue, y % 2 === 0 ? 0.1 : 0.2);
    }
  }
  b.letters(BRACE_C_ROWS, at.x - 9, at.y - 4, C.blueHot, 1);
  for (let j = 0; j < 15; j++) {
    const half = Math.floor(j / 2) + 2;
    b.rect(at.x - half, at.y + 34 - j, half * 2, 1, C.blue, 0.1);
  }
}

/** The fighters' places, with room for the mist behind each. */
const PLACES = [heroX + 1, bossX - 1] as const;

/** A soft cloud behind each fighter, so a dark head never sits on a lit window. */
function paintMistBehind(b: Brush): void {
  const rx = 44;
  const ry = 32;
  const cy = 126;
  for (const cx of PLACES) {
    for (let y = cy - ry; y < GROUND; y++) {
      for (let x = cx - rx; x < cx + rx; x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1) b.set(x, y, C.mist, Math.floor(Math.min(0.86, (1 - d) * 1.9) * 6 + dither(x, y)) / 6);
      }
    }
  }
}

/** A thin mist before the railing too, so dark legs stay readable on it. */
function paintMistBefore(b: Brush): void {
  const rx = 41;
  for (const cx of PLACES) {
    for (let y = 116; y < GROUND; y++) {
      for (let x = cx - rx; x < cx + rx; x++) {
        b.set(x, y, C.mistLit, Math.floor(0.52 * (1 - ((x - cx) / rx) ** 2) * 8 + dither(x, y)) / 8);
      }
    }
  }
}

/** The nearest roofs, below the railing, as [middle, half width, top row]: dark and quiet. */
const NEAR_ROOFS = [[18, 30, 124], [78, 34, 128], [146, 38, 126], [206, 30, 129]] as const;

function paintNearRoofs(b: Brush): void {
  const random = scatter(5);
  for (const [x, half, y] of NEAR_ROOFS) {
    paintRoof(b, x, y, half, 9, NEAR_ROOF, 4);
    b.rect(x - half + 6, y + 10, half * 2 - 12, GROUND - y - 10, C.near);
    for (let i = x - half + 10; i < x + half - 10; i += 7) if (random() < 0.4) b.litRect(i, y + 13, 3, 2, C.warm, 0.3);
  }
}

/** The pavilion on the right: a deep roof on red posts, its lattice lit from inside. */
function paintPavilion(b: Brush): void {
  const mid = 287;
  b.rect(250, 100, 74, 44, C.stoneDark);
  for (let y = 106; y < 141; y++) {
    for (let x = 256; x < W; x++) {
      if ((x - 256) % 8 === 0 || (y - 106) % 7 === 0) b.set(x, y, C.wood);
      else b.lit(x, y, mix(C.paper, C.paperLit, Math.max(0, 1 - Math.hypot((x - 288) / 34, (y - 122) / 20))), 0.16);
    }
  }
  for (const post of [252, 283, 315]) {
    b.rect(post, 98, 5, 46, C.wood);
    b.rect(post, 98, 1, 46, C.woodLit);
    b.rect(post - 1, 141, 7, 3, C.stone);
    b.rect(post - 2, 97, 9, 3, C.woodLit);
    b.rect(post - 2, 99, 9, 1, C.wood);
  }
  b.rect(248, 93, 78, 4, C.wood);
  b.rect(248, 93, 78, 1, C.woodLit);
  for (let x = 250; x < W; x += 5) {
    b.set(x, 95, C.amber);
    b.set(x + 1, 95, C.woodLit);
  }
  paintRoof(b, mid, 68, 50, 27, CITY_ROOF, 14);
  b.rect(mid - 18, 64, 37, 4, C.roofDark);
  b.rect(mid - 18, 64, 37, 1, C.ridge);
  for (const side of [-1, 1]) {
    b.rect(mid + side * 19 - 1, 60, 3, 7, C.roofDark);
    b.set(mid + side * 19, 60, C.ridge);
    b.set(mid + side * 20, 59, C.ridge);
  }
  b.rect(246, 144, 80, 6, C.stone);
  b.rect(246, 144, 80, 1, C.stoneLit);
  for (let x = 254; x < W; x += 11) b.rect(x, 145, 1, 5, C.stoneDark);
}

/** The floor's rows of tiles as [height, tile length, offset], nearer rows larger. */
const TILE_ROWS = [[5, 22, 0], [6, 27, 12], [8, 33, 5], [10, 40, 20]] as const;

/** The wet roof: tiles that give the city back, more where a puddle lies. Painted before what stands on it. */
function paintFloor(b: Brush): void {
  let top = GROUND + 1;
  for (const [h, length, offset] of TILE_ROWS) {
    for (let y = top; y < top + h; y++) {
      for (let x = 0; x < W; x++) {
        const along = x - offset + length;
        const joint = y === top + h - 1 || along % length === 0;
        b.set(x, y, joint ? C.joint : (Math.floor(along / length) + top) % 3 === 0 ? C.tileDark : C.tile);
      }
    }
    top += h;
  }
  for (let y = GROUND + 1; y < H; y++) {
    const down = y - GROUND;
    const from = Math.max(0, GROUND - 2 - Math.round(down * 3.1));
    for (let x = 0; x < W; x++) {
      const ripple = Math.round(Math.sin(y * 1.7 + x * 0.05) * 1.4);
      const source = (from * W + Math.min(W - 1, Math.max(0, x + ripple))) * 3;
      const puddle = Math.sin(x * 0.045 + y * 0.21) + Math.sin(x * 0.11 - y * 0.3) > 0.1;
      const k = (puddle ? 0.5 : 0.2) * (1 - down / 46);
      b.set(x, y, [b.paint[source] ?? 0, b.paint[source + 1] ?? 0, b.paint[source + 2] ?? 0], k);
      for (let n = 0; n < 3; n++) b.light[(y * W + x) * 3 + n] = (b.light[source + n] ?? 0) * k * 0.5;
    }
  }
  b.rect(0, GROUND, W, 1, C.stoneLit);
}

/** The stone railing with carved posts, up to the pavilion's base. */
function paintRailing(b: Brush): void {
  const end = 246;
  b.rect(0, 134, end, 3, C.stone);
  b.rect(0, 134, end, 1, C.stoneLit);
  b.rect(0, 144, end, 2, C.stone);
  b.rect(0, 144, end, 1, C.stoneLit, 0.7);
  for (let x = 4; x < end; x += 30) {
    b.rect(x, 129, 6, 21, C.stone);
    b.rect(x, 129, 1, 21, C.stoneLit);
    b.rect(x + 5, 129, 1, 21, C.stoneDark);
    b.rect(x - 1, 128, 8, 2, C.stoneLit);
    b.rect(x + 1, 125, 4, 3, C.stone);
    b.rect(x + 1, 125, 3, 1, C.stoneLit);
    for (let i = x + 12; i < Math.min(x + 26, end - 2); i += 6) {
      b.rect(i, 137, 2, 7, C.stoneDark);
      b.set(i, 138, C.stone);
    }
  }
}

/** The 武 banner, hung in folds from a pole's arm on the left. */
function paintBanner(b: Brush): void {
  b.rect(46, 26, 3, GROUND - 26, C.near);
  b.rect(46, 26, 1, GROUND - 26, C.nearLit);
  b.rect(44, 28, 38, 2, C.near);
  b.rect(44, 28, 38, 1, C.stoneLit);
  for (let j = 0; j < 42; j++) {
    for (let i = 0; i < 22; i++) {
      if (j > 37 && (i + j) % 4 > 1) continue; // the torn hem
      const fold = Math.sin(i * 0.75 + j * 0.12);
      b.set(53 + i, 31 + j, j < 2 || fold < -0.5 ? C.clothDark : fold > 0.45 ? C.clothLit : C.cloth);
    }
  }
  WU_ROWS.forEach((row, j) => {
    [...row].forEach((cell, i) => {
      if (cell === '#') b.set(57 + i, 44 + j, C.glyph);
    });
  });
}

/** The paper lanterns' top-left corners. */
const LANTERNS = [[76, 33], [242, 100], [266, 101], [301, 101], [8, 108]] as const;

function paintLanterns(b: Brush): void {
  for (const [x, y] of LANTERNS) {
    b.rect(x + 3, y - 4, 1, 4, C.near);
    LANTERN_ROWS.forEach((row, j) => {
      [...row].forEach((cell, i) => {
        if (cell === 'b') b.set(x + i, y + j, C.wood);
        else if (cell === 'a') b.lit(x + i, y + j, C.amberDeep, 0.5);
        else if (cell === 'A') b.lit(x + i, y + j, C.amber, 0.8);
        else if (cell === 'Y') b.lit(x + i, y + j, C.amberHot, 1);
      });
    });
  }
  b.rect(11, 118, 2, 11, C.near); // the post of the one on the railing
}

/**
 * The battle's background and its light, each 320 x 180 packed colours (pixelfx order), from the sky down to
 * the floor whose top line is `STAGE_LAYOUT.groundY`. Nothing is random: it is the same picture every time.
 */
export function paintStage(): StagePicture {
  const b = createBrush(W, H);
  paintSky(b);
  paintMoon(b);
  paintTowers(b);
  haze(b, 70, 130, C.farHaze, 0.05, 0.5);
  paintStreet(b);
  paintCables(b);
  paintSigns(b);
  paintHologram(b);
  haze(b, 104, GROUND, C.streetHaze, 0.1, 0.62);
  paintMistBehind(b);
  paintNearRoofs(b);
  paintPavilion(b);
  paintFloor(b);
  paintRailing(b);
  paintMistBefore(b);
  paintBanner(b);
  paintLanterns(b);
  const byte = (i: number): number => Math.round(b.paint[i] ?? 0);
  return {
    pixels: Uint32Array.from({ length: W * H }, (_, i) => ((255 << 24) | (byte(i * 3 + 2) << 16) | (byte(i * 3 + 1) << 8) | byte(i * 3)) >>> 0),
    glow: bloom(b.light, W, H),
  };
}

let painted: StagePicture | undefined;

/** The stage as every battle shows it: painted when the first battle opens, then kept. */
export function stagePicture(): StagePicture {
  return (painted ??= paintStage());
}
