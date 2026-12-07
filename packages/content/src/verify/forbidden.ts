// P1: content code must not be able to switch off the -O2 -Werror warning/UB gate (D7). Any pragma can
// (`#pragma clang diagnostic ignored`, `#pragma clang optimize off`), and so can a GNU line marker that
// declares the rest of the file a system header (`# 1 "x.h" 1 3`). Attributes can too: `optnone` keeps
// a function at -O0 in the -O2 run, so the two runs agree even on undefined behaviour. Trigraphs (on
// under -std=c11), the `__has_include` family and comment marks inside a header name `<…>` can hide a
// directive from the normalized copy below.
// The detector over-matches on purpose: a false error costs a contributor one rewrite, a miss silently
// disables the gate.

/** A directive line: `#pragma`, `#line`, or a GNU line marker `# <number>`. */
const DIRECTIVE = /^\s*#\s*(?:pragma\b|line\b|\d)/m;
/** The `_Pragma` operator; its `(` can come from a macro, so the identifier alone is enough. */
const PRAGMA_OPERATOR = /\b_Pragma\b/;
/** Token pasting can build `_Pragma` from pieces (`CAT(_Pra, gma)`), so `##` is refused too. */
const TOKEN_PASTE = /##/;
/**
 * Trigraphs are replaced in translation phase 1, even inside literals and comments: `??=` becomes `#`
 * and `??/` a backslash that can splice lines. Any `??` in the original is refused.
 */
const TRIGRAPH = /\?\?/;
/** Inside a header name `<…>`, `/*` is not a comment, but the normalized copy would treat it as one. */
const HAS_INCLUDE = /\b__has_(?:include_next|include|embed)\b/;
/**
 * The same trick through `#include <…>` (or any other header name): `/*` or `//` between `<` and `>` on
 * one line. Checked on the splice-joined original, before comments are stripped. Over-matches on purpose
 * (`a < b // c > d` is refused too).
 */
const HEADER_NAME_COMMENT = /<[^<>\n]*\/[*/][^<>\n]*>/;
/** `optnone` is matched as a substring on purpose, to catch `__optnone__`, `[[clang::optnone]]` and the word in a literal. */
const ATTRIBUTE = /\b__attribute(?:__)?\b|\b__declspec\b|optnone/;
/**
 * Standard attributes `[[…]]`; the two brackets may be separate tokens (`[ [`). The digraph spelling
 * `<:<:` is caught through the normalized copy, which maps `<:` to `[`.
 */
const STANDARD_ATTRIBUTE = /\[\s*\[/;

export const FORBIDDEN_MESSAGE =
  '콘텐츠 코드에는 #pragma, _Pragma, 줄 표시 지시문(#line, # 숫자), 토큰 붙이기(##)를 쓸 수 없습니다';
export const TRIGRAPH_MESSAGE =
  '콘텐츠 코드에는 ??를 쓸 수 없습니다(-std=c11에서는 ??= 같은 삼중자가 다른 문자로 바뀝니다). 물음표 두 개는 "?\\?"처럼 쓰십시오';
export const HAS_INCLUDE_MESSAGE = '콘텐츠 코드에는 __has_include, __has_include_next, __has_embed를 쓸 수 없습니다';
export const HEADER_NAME_COMMENT_MESSAGE =
  '콘텐츠 코드에서는 < > 안에 /* 나 //를 쓸 수 없습니다(헤더 이름 안의 주석 기호는 검사를 속일 수 있습니다)';
export const ATTRIBUTE_MESSAGE = '콘텐츠 코드에는 속성(__attribute__, __declspec, [[…]], optnone)을 쓸 수 없습니다';

/** Digraphs that can spell a banned construct: `%:` (`#`), and `<:` `:>` (`[` `]`, so `<:<:` is `[[`). */
const DIGRAPHS: Readonly<Record<string, string>> = { '%:': '#', '<:': '[', ':>': ']' };

/**
 * Line ends as clang reads them in translation phase 1: CRLF, a lone CR and LF CR each end one line.
 * Loaded files are already LF-only, but a YAML escape (`"\r"`, `"\x0d"`, `"\u000d"`) can still put a
 * CR into content code, and a check that only knows LF would miss the line end it makes.
 */
function normalizeLineEnds(code: string): string {
  return code.replace(/\r\n?|\n\r/g, '\n');
}

/**
 * Removes line splices, as translation phase 2 does. Clang also splices a backslash followed by
 * horizontal white space and then the newline (with only a warning). Expects normalized line ends.
 */
function joinSplices(code: string): string {
  return code.replace(/\\[ \t\f\v]*\n/g, '');
}

/**
 * A copy of `code` laid out the way the preprocessor sees directives: line ends normalized, line
 * splices removed, comments replaced by a space (a newline if the comment spans lines), the
 * contents of string and character literals dropped, and the digraphs `%:`, `<:`, `:>` mapped to
 * `#`, `[`, `]`.
 * Literals end at their closing quote or at the end of the line, like the compiler's lexer.
 */
export function normalizeForDirectives(code: string): string {
  const text = joinSplices(normalizeLineEnds(code));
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
  // One left-to-right pass, like the lexer: `%:>` is `%:` then `>`, not `%` then `:>`.
  return out.replace(/%:|<:|:>/g, (digraph) => DIGRAPHS[digraph] as string);
}

/**
 * Why `code` may not be content code, or undefined when it may. Checks run in this order and the
 * first hit wins: `??` in the original; a pragma, line directive or token pasting; the
 * `__has_include` family; `/*` or `//` inside `<…>` in the splice-joined original; attributes.
 * The directive, `__has_include` and attribute checks look at both the original and the normalized
 * copy, so splices, comments and digraphs cannot hide them. Every check sees normalized line ends,
 * so a CR cannot hide anything either.
 */
export function forbiddenReason(original: string): string | undefined {
  const code = normalizeLineEnds(original);
  if (TRIGRAPH.test(code)) return TRIGRAPH_MESSAGE;
  const normalized = normalizeForDirectives(code);
  const either = (pattern: RegExp): boolean => pattern.test(code) || pattern.test(normalized);
  if (either(DIRECTIVE) || either(PRAGMA_OPERATOR) || TOKEN_PASTE.test(normalized)) return FORBIDDEN_MESSAGE;
  if (either(HAS_INCLUDE)) return HAS_INCLUDE_MESSAGE;
  if (HEADER_NAME_COMMENT.test(joinSplices(code))) return HEADER_NAME_COMMENT_MESSAGE;
  if (either(ATTRIBUTE) || either(STANDARD_ATTRIBUTE)) return ATTRIBUTE_MESSAGE;
  return undefined;
}

/** True when `code` fails any `forbiddenReason` check (the name predates the non-directive checks). */
export function hasForbiddenDirective(code: string): boolean {
  return forbiddenReason(code) !== undefined;
}
