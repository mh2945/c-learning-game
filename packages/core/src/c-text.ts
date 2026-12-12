// C source text as clang's first translation phases leave it. Internal to the package: `index.ts` does not
// re-export this module.

/** Trigraphs (replaced in translation phase 1 under `-std=c11`, even inside literals and comments). */
const TRIGRAPHS: Readonly<Record<string, string>> = {
  '??=': '#',
  '??/': '\\',
  "??'": '^',
  '??(': '[',
  '??)': ']',
  '??!': '|',
  '??<': '{',
  '??>': '}',
  '??-': '~',
};

/**
 * Every line end as `\n`. Clang ends a line at `\n`, `\r\n`, a lone `\r` and `\n\r` alike (and splices
 * a backslash before any of them), so the checks that read code, which know only `\n`, start from this.
 */
export function unifyLineEnds(code: string): string {
  return code.replace(/\r\n?|\n\r/g, '\n');
}

/**
 * Translation phases 1 and 2 on `\n`-only text: trigraphs replaced, then line splices (backslash +
 * newline) removed.
 */
export function physicalToLogical(code: string): string {
  return code.replace(/\?\?[=/'()!<>-]/g, (trigraph) => TRIGRAPHS[trigraph] as string).replace(/\\\n/g, '');
}
