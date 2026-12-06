import { packColor } from '../fx/actor.ts';
import { STAGE_LAYOUT } from './choreography.ts';

// The night workshop in the plate tokens (additive light needs a dark ground): --plate, with the type
// cases and floor in --plate-2 and their edges in --plate-line. The compartments are --ink-deep, and a
// sort here and there catches the light in lead or brass.
const COLOR = {
  plate: packColor('#191E29'),
  seam: packColor('#161A24'),
  case: packColor('#252B38'),
  edge: packColor('#3A4254'),
  cell: packColor('#0F1219'),
  lead: packColor('#3A4254'),
  brass: packColor('#B08A43'),
  floor: packColor('#252B38'),
  board: packColor('#1E2330'),
} as const;

/** Compartment widths in a type-case row, repeated (wide ones for the common sorts). */
const CELL_WIDTHS = [7, 7, 10, 7, 13] as const;

/**
 * The battle's background, width x height packed colours (pixelfx order): a dark wall of planks, three
 * type cases full of compartments with a few sorts glinting, a bench edge, and a board floor whose top
 * line is `STAGE_LAYOUT.groundY`. Fixed arithmetic, no randomness: the same picture every time. Paint it
 * once.
 */
export function paintWorkshop(width: number, height: number): Uint32Array {
  const pixels = new Uint32Array(width * height).fill(COLOR.plate);
  const fill = (x: number, y: number, w: number, h: number, color: number): void => {
    const x0 = Math.max(0, x);
    const x1 = Math.min(width, x + w);
    if (x1 <= x0) return;
    for (let j = Math.max(0, y); j < Math.min(height, y + h); j++) pixels.fill(color, j * width + x0, j * width + x1);
  };
  const ground = Math.min(STAGE_LAYOUT.groundY, height - 1);

  // Wall planks.
  for (let x = 12; x < width; x += 28) fill(x, 0, 1, ground, COLOR.seam);

  // Three type cases, four rows of compartments each.
  const left = 20;
  const right = width - 20;
  for (let shelf = 0; shelf < 3; shelf++) {
    const top = 22 + shelf * 30;
    fill(left - 2, top - 2, right - left + 4, 26, COLOR.case);
    fill(left - 2, top - 2, right - left + 4, 1, COLOR.edge);
    for (let row = 0; row < 4; row++) {
      const y = top + 1 + row * 5;
      let x = left + 1;
      for (let i = row + shelf; ; i++) {
        const w = CELL_WIDTHS[i % CELL_WIDTHS.length] ?? 7;
        if (x + w > right) break;
        fill(x, y, w - 1, 4, COLOR.cell);
        for (let s = 1; s < w - 2; s++) {
          if (((x + s) * 7 + y * 13 + shelf) % 11 !== 0) continue;
          fill(x + s, y + 1 + (s % 2), 1, 2, (x + s + y) % 9 === 0 ? COLOR.brass : COLOR.lead);
        }
        x += w;
      }
    }
  }

  // The bench edge under the cases.
  fill(0, 112, width, 3, COLOR.case);
  fill(0, 112, width, 1, COLOR.edge);

  // The floor: boards with staggered joints, then its top line.
  fill(0, ground, width, height - ground, COLOR.floor);
  for (const [y, offset] of [
    [157, 0],
    [165, 23],
    [173, 9],
  ] as const) {
    fill(0, y, width, 1, COLOR.board);
    for (let x = offset; x < width; x += 46) fill(x, y - 7, 1, 7, COLOR.board);
  }
  fill(0, ground, width, 1, COLOR.edge);
  return pixels;
}
