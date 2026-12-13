// Drawings made from a drawing: what a blow changes on the fighter that stands.

/** A block of cells laid over a fighter, its top-left at (x, y) in the fighter's own columns and rows. */
export interface Block {
  x: number;
  y: number;
  rows: readonly string[];
}

/**
 * What a fighting drawing changes: the cells it clears ([x0, y0, x1, y1], inclusive), the clothes that show where
 * an arm hung (`under`: drawn in empty cells only, beneath a cape), and what it lays over everything.
 */
export interface Patch {
  cut: readonly (readonly [number, number, number, number])[];
  under?: readonly Block[];
  draw: readonly Block[];
  /** Legs: they stay on the floor while the body, and what it holds, sinks. */
  legs?: true;
}

/** The three drawings of a boss's blow, over its own: the arm drawn back, swung over and brought down. */
export interface Blow {
  windup: Patch;
  swing: Patch;
  strike: Patch;
}

/** Room round a fighter's grid for a raised or outstretched weapon (the same left and right, so the feet stay). */
const SIDE = 14;
const ABOVE = 9;

/** `rows` on a grid with `SIDE` empty columns each side and `ABOVE` empty rows on top. */
function widened(rows: readonly string[]): string[][] {
  const w = (rows[0]?.length ?? 0) + SIDE * 2;
  const side = '.'.repeat(SIDE);
  return [...Array.from({ length: ABOVE }, () => [...'.'.repeat(w)]), ...rows.map((row) => [...side, ...row, ...side])];
}

/** Lays a block's cells over the grid. A cell off the grid is a mistake in the drawing, so it throws. */
function lay(grid: string[][], { x, y, rows }: Block): void {
  rows.forEach((row, j) => {
    [...row].forEach((cell, i) => {
      if (cell === '.') return;
      const line = grid[y + j + ABOVE];
      if (line?.[x + i + SIDE] === undefined) throw new RangeError(`a cell at (${x + i}, ${y + j}) is off the grid`);
      line[x + i + SIDE] = cell;
    });
  });
}

/** `rows` with only the cells that are empty in `grid`. */
function behind(grid: readonly (readonly string[])[], { x, y, rows }: Block): Block {
  const empty = (i: number, j: number): boolean => ' .'.includes(grid[y + j + ABOVE]?.[x + i + SIDE] ?? 'x');
  return { x, y, rows: rows.map((row, j) => [...row].map((cell, i) => (empty(i, j) ? cell : '.')).join('')) };
}

/**
 * A fighter's rows with `patches` on: every cut first, then the clothes under an arm, then what is worn over them
 * (a space in `worn` is a cell it hides), then the new cells. `rigid` marks the new cells but the legs', so a staff
 * that crosses the scarf does not wave with it, and an arm sinks with its shoulder. `under` is the fighter without
 * them: what shows where the arm moves off the body it lay on.
 */
export function patched(rows: readonly string[], worn: readonly string[], patches: readonly Patch[]): { rows: string[]; under: string[]; rigid: Uint8Array } {
  const grid = widened(rows);
  for (const { cut } of patches) {
    for (const [x0, y0, x1, y1] of cut) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lay(grid, { x, y, rows: [' '] });
    }
  }
  for (const { under = [] } of patches) for (const block of under) lay(grid, behind(grid, block));
  lay(grid, { x: 0, y: 0, rows: worn });
  const below = grid.map((row) => [...row]);
  const fresh = grid.map((row) => row.map(() => '.'));
  for (const { draw, legs } of patches) {
    for (const block of draw) {
      lay(grid, block);
      lay(legs === true ? below : fresh, block);
    }
  }
  const read = (cells: readonly (readonly string[])[]): string[] => cells.map((row) => row.join('').replaceAll(' ', '.'));
  return {
    rows: read(grid),
    under: read(below),
    rigid: Uint8Array.from(fresh.flat(), (cell) => (cell === '.' ? 0 : 1)),
  };
}
