// P1: content code must not be able to switch off the -O2 -Werror warning/UB gate (D7). Any pragma can
// (`#pragma clang diagnostic ignored`, `#pragma clang optimize off`), and so can a GNU line marker that
// declares the rest of the file a system header (`# 1 "x.h" 1 3`). The detector over-matches on
// purpose: a false error costs a contributor one rewrite, a miss silently disables the gate.

/** A directive line: `#pragma`, `#line`, or a GNU line marker `# <number>`. */
const DIRECTIVE = /^\s*#\s*(?:pragma\b|line\b|\d)/m;
/** The `_Pragma` operator; its `(` can come from a macro, so the identifier alone is enough. */
const PRAGMA_OPERATOR = /\b_Pragma\b/;
/** Token pasting can build `_Pragma` from pieces (`CAT(_Pra, gma)`), so `##` is refused too. */
const TOKEN_PASTE = /##/;

export const FORBIDDEN_MESSAGE =
  '콘텐츠 코드에는 #pragma, _Pragma, 줄 표시 지시문(#line, # 숫자), 토큰 붙이기(##)를 쓸 수 없습니다';

/**
 * A copy of `code` laid out the way the preprocessor sees directives: line splices (backslash +
 * newline) removed, comments replaced by a space (a newline if the comment spans lines), the
 * contents of string and character literals dropped, and the `%:` digraph mapped to `#`.
 * Literals end at their closing quote or at the end of the line, like the compiler's lexer.
 */
export function normalizeForDirectives(code: string): string {
  const text = code.replace(/\\\r?\n/g, '');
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

/** True when `code` uses a pragma, a line directive or token pasting, even hidden by splices, comments or `%:`. */
export function hasForbiddenDirective(code: string): boolean {
  const normalized = normalizeForDirectives(code);
  return (
    DIRECTIVE.test(code) ||
    DIRECTIVE.test(normalized) ||
    PRAGMA_OPERATOR.test(code) ||
    PRAGMA_OPERATOR.test(normalized) ||
    TOKEN_PASTE.test(normalized)
  );
}
