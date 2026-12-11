/**
 * True for a directive line of the splice-joined text: `#` or `%:` (a `??=` is already `#`) after
 * optional whitespace and comments. A line that ends a comment begun on an earlier line counts from its
 * `*\/`, since that comment is whitespace too and the `#` after it can still start a directive. A comment
 * here cannot run past its own `*\/`: code between two comments is never taken for a comment, and an
 * unclosed `/*` is no skip. Start points are position 0 and the position after every `*\/` (an
 * overlapping `/*\/` counts). From a start the skip is deterministic, so a position that failed once
 * fails for every later walk that reaches it; walking each position at most once keeps this linear.
 * Internal to the package: `index.ts` does not re-export this module.
 */
export function isDirectiveLine(line: string): boolean {
  const failed = new Uint8Array(line.length + 1);
  const lastClose = line.lastIndexOf('*/');
  const walk = (start: number): boolean => {
    let p = start;
    while (failed[p] === 0) {
      failed[p] = 1;
      const c = line[p];
      if (c === ' ' || c === '\t' || c === '\f' || c === '\v') p++;
      else if (c === '#' || (c === '%' && line[p + 1] === ':')) return true;
      else if (c === '/' && line[p + 1] === '*' && lastClose >= p + 2) p = line.indexOf('*/', p + 2) + 2;
      else return false;
    }
    return false;
  };
  if (walk(0)) return true;
  for (let i = line.indexOf('*/'); i !== -1; i = line.indexOf('*/', i + 1)) {
    if (walk(i + 2)) return true;
  }
  return false;
}
