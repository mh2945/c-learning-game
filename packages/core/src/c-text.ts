// C source text as clang's first translation phases leave it, and its tokens. Internal to the package: `index.ts` does not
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

type TokenKind = 'word' | 'number' | 'char' | 'string' | 'punctuator';
export interface Token {
  kind: TokenKind;
  text: string;
}

/** One token or one piece of blank (a comment counts as blank). Always matches, so a scan always moves on. */
const PIECE =
  /(?<blank>\s+|\/\/[^\n]*|\/\*[^]*?(?:\*\/|$))|(?<string>(?:u8|[uUL])?"(?:[^"\\\n]|\\.)*"?)|(?<char>[uUL]?'(?:[^'\\\n]|\\.)*'?)|(?<number>\.?\d(?:[eEpP][+-]|[\w.])*)|(?<word>[A-Za-z_]\w*)|(?<punctuator><<=|>>=|\.\.\.|->|\+\+|--|<<|>>|[<>=!*/%+\-&^|]=|&&|\|\||##|[^])/y;
/** After a `#` that starts a line: `include` and its header name. What follows on the line is read as usual. */
const INCLUDE = /[ \t]*include\b[ \t]*(?:<[^>\n]*>|"[^"\n]*")?/y;

/** The code's tokens, without comments and `#include` with its header name (`<sys/types.h>` is no division). */
export function tokenize(code: string): Token[] {
  const text = physicalToLogical(unifyLineEnds(code));
  const tokens: Token[] = [];
  let lineStart = true;
  let at = 0;
  while (at < text.length) {
    PIECE.lastIndex = at;
    const groups = PIECE.exec(text)?.groups ?? {};
    const [kind, piece] = Object.entries(groups).find(([, value]) => value !== undefined) ?? ['punctuator', text[at] ?? ''];
    at += piece.length;
    if (kind === 'blank') {
      lineStart ||= piece.includes('\n');
      continue;
    }
    if (piece === '#' && lineStart) {
      INCLUDE.lastIndex = at;
      const include = INCLUDE.exec(text);
      if (include !== null) {
        at += include[0].length;
        continue;
      }
    }
    lineStart = false;
    tokens.push({ kind: kind as TokenKind, text: piece });
  }
  return tokens;
}

/** A C number's value, whatever its notation and suffix; NaN for one that is none. */
export function numberValue(text: string): number {
  if (/^0x/i.test(text)) return Number(text.replace(/[uUlL]+$/, ''));
  if (/^0[0-7]+[uUlL]*$/.test(text)) return Number.parseInt(text, 8);
  return Number(text.replace(/[uUlLfF]+$/, ''));
}
