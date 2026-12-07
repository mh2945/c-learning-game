import type { RunResponse } from './schema/run.ts';

export function judgeMission(resp: RunResponse, testCount: number): { passed: boolean; clean: boolean } {
  const passed =
    testCount > 0 &&
    resp.compile.ok &&
    resp.results.length === testCount &&
    resp.results.every((r) => r.passed === true);
  const clean = passed && !resp.compile.diagnostics.some((d) => d.severity === 'warning');
  return { passed, clean };
}

// The clean-code bonus means "no warnings", so code that switches warnings off cannot earn it. This is
// a sibling of the M3 content check (packages/content/src/verify/forbidden.ts), which core cannot
// import; it flags only what can silence a warning. It over-matches on purpose: a false hit costs the
// learner the +5 bonus, a miss lets silenced warnings earn it.

/**
 * A line-start directive that can silence warnings: `#pragma clang|GCC diagnostic|system_header`,
 * `#line`, or a GNU line marker `# <number>` (its flag 3 makes the rest of the file a system header).
 * The `\s` after `#` may cross a line break: a comment that spans lines sits between `#` and the name
 * in the normalized copy. Before `#` only same-line blanks count: under the `m` flag `^` already tries
 * every line start, and a `\s*` there would rescan a run of blank lines from each of its starts.
 */
const SUPPRESSING_DIRECTIVE = /^[ \t\f\v]*#\s*(?:pragma\s+(?:clang|GCC)\s+(?:diagnostic|system_header)\b|line\b|\d)/m;
/** The `_Pragma` operator; its `(` can come from a macro, so the identifier alone is enough. */
const PRAGMA_OPERATOR = /\b_Pragma\b/;
/** Token pasting can build `_Pragma` from pieces (`CAT(_Pra, gma)`). Checked on the normalized copy only. */
const TOKEN_PASTE = /##/;
/** Inside a header name `<…>`, `/*` opens no comment, but the normalized copy would treat it as one. */
const HAS_INCLUDE = /\b__has_(?:include_next|include|embed)\b/;
/**
 * The same trick through `#include <…>`: `/*` or `//` between `<` and `>` on one (splice-joined) line.
 * Checked on directive lines only (`DIRECTIVE_LINE`): a header name exists only there (`#include`,
 * `#include_next`, `#import`, `#embed`, `#if __has_include(…)`), and elsewhere `a < b // a -> b` is
 * ordinary code with an ordinary comment, which must keep the clean bonus.
 */
const HEADER_NAME_COMMENT = /<[^<>\n]*\/[*/][^<>\n]*>/;
/**
 * A directive line of the splice-joined text: `#` or `%:` (a `??=` is already `#`) after optional
 * whitespace and comments. A line that ends a comment begun on an earlier line counts from its `*\/`,
 * since that comment is whitespace too and the `#` after it can still start a directive. A comment
 * here cannot run past its own `*\/` (no lazy `.*?`): a line of adjacent comments then has one reading
 * instead of exponentially many, and code between two comments is never taken for a comment.
 */
const DIRECTIVE_LINE = /(?:^|\*\/)(?:[ \t\f\v]|\/\*(?:[^*]|\*(?!\/))*\*\/)*(?:#|%:)/;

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
 * a backslash before any of them), so the checks below, which know only `\n`, start from this.
 */
function unifyLineEnds(code: string): string {
  return code.replace(/\r\n?|\n\r/g, '\n');
}

/**
 * Translation phases 1 and 2 on `\n`-only text: trigraphs replaced, then line splices (backslash +
 * newline) removed.
 */
function physicalToLogical(code: string): string {
  return code.replace(/\?\?[=/'()!<>-]/g, (trigraph) => TRIGRAPHS[trigraph] as string).replace(/\\\n/g, '');
}

/**
 * A copy of `code` laid out the way the preprocessor sees directives: trigraphs replaced, line splices
 * removed, comments replaced by a space (a newline if the comment spans lines), the contents of string
 * and character literals dropped, and the digraph `%:` mapped to `#`. Literals end at their closing
 * quote or at the end of the line, like the compiler's lexer.
 */
function normalizeForDirectives(code: string): string {
  const text = physicalToLogical(code);
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text[i] as string;
    const next = text[i + 1];
    if (c === '/' && next === '*') {
      const close = text.indexOf('*/', i + 2);
      const end = close === -1 ? text.length : close + 2;
      out += text.slice(i, end).includes('\n') ? '\n' : ' ';
      i = end;
    } else if (c === '/' && next === '/') {
      const newline = text.indexOf('\n', i);
      out += ' ';
      i = newline === -1 ? text.length : newline;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      out += c + c;
      i = j < text.length && text[j] === c ? j + 1 : Math.min(j, text.length);
    } else {
      out += c;
      i++;
    }
  }
  return out.replaceAll('%:', '#');
}

/** A directive line (after phases 1 and 2) whose header name holds `/*` or `//`. */
function hasHeaderNameComment(code: string): boolean {
  return physicalToLogical(code)
    .split('\n')
    .some((line) => DIRECTIVE_LINE.test(line) && HEADER_NAME_COMMENT.test(line));
}

/**
 * True when `code` may switch compiler warnings off, so a warning-free pass must not earn the clean
 * bonus. Line ends are unified first (`\r\n`, a lone `\r` and `\n\r` become `\n`, as clang reads them).
 * The directive, `_Pragma` and `__has_include` checks then look at that text and at a normalized copy
 * (splices, comments and literals removed, `%:` and trigraphs mapped), so none of those can hide them;
 * token pasting is looked for in the normalized copy only. Comment marks inside `<…>` on a directive
 * line count too, since a header name can fool the comment stripping.
 */
export function suppressesDiagnostics(code: string): boolean {
  const source = unifyLineEnds(code);
  const normalized = normalizeForDirectives(source);
  const either = (pattern: RegExp): boolean => pattern.test(source) || pattern.test(normalized);
  return (
    either(SUPPRESSING_DIRECTIVE) ||
    either(PRAGMA_OPERATOR) ||
    TOKEN_PASTE.test(normalized) ||
    either(HAS_INCLUDE) ||
    hasHeaderNameComment(source)
  );
}
