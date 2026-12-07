import { describe, expect, it } from 'vitest';
import {
  ATTRIBUTE_MESSAGE,
  FORBIDDEN_MESSAGE,
  HAS_INCLUDE_MESSAGE,
  HEADER_NAME_COMMENT_MESSAGE,
  TRIGRAPH_MESSAGE,
  forbiddenReason,
  hasForbiddenDirective,
  normalizeForDirectives,
} from './forbidden.ts';

const body = 'int main(void) {\n  int unused = 3;\n  return 0;\n}\n';
const W = '"clang diagnostic ignored \\"-Wunused-variable\\""';

describe('hasForbiddenDirective', () => {
  // Every case below compiles at -O2 -Werror through the runner while `int unused = 3;` is in main,
  // i.e. each one switches the warning gate off (probed before this detector was written).
  it.each([
    ['#pragma', `#pragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['# pragma with spaces', `  #  pragma once\n${body}`],
    ['the %: digraph', `%:pragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a comment between # and pragma', `#/**/pragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a multi-line comment between # and pragma', `#/*\n*/pragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a line splice inside pragma', `#pra\\\ngma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a line splice with CRLF', `#pra\\\r\ngma clang diagnostic ignored "-Wunused-variable"\r\n${body}`],
    ['a GNU line marker (system header)', `# 1 "x.h" 1 3\n${body}`],
    ['#line', `#line 1 "x.h"\n${body}`],
    ['_Pragma', `_Pragma(${W})\n${body}`],
    ['_Pragma split by a splice', `_Pra\\\ngma(${W})\n${body}`],
    ['_Pragma with its parenthesis from a macro', `#define LP (\n_Pragma LP ${W})\n${body}`],
    ['_Pragma built by token pasting', `#define CAT(a, b) a##b\nCAT(_Pra, gma)(${W})\n${body}`],
    ['_Pragma built by %:%: pasting', `#define CAT(a, b) a%:%:b\nCAT(_Pra, gma)(${W})\n${body}`],
    ['%:pragma between a "/*" and a "*/" string', `const char *a = "/*";\n%:pragma clang diagnostic ignored "-Wunused-variable"\nconst char *b = "*/";\n${body}`],
    ["%:pragma between two '\"' characters", `const char c = '"';\n%:pragma clang diagnostic ignored "-Wunused-variable"\nconst char d = '"';\n${body}`],
  ])('rejects %s', (_name, code) => {
    expect(hasForbiddenDirective(code)).toBe(true);
  });

  // Clang ends a line at a lone CR and at LF CR as well as at LF and CRLF, so each of these hides a
  // pragma (or ##) from a check that only knows LF. A YAML "\r" escape puts a lone CR into content code.
  it.each([
    ['a // comment ended by a lone CR before %:pragma', `// x\r%:pragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a splice made of backslash + CR', `#pr\\\ragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a splice made of backslash + LF CR', `#pr\\\n\ragma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['## after a // comment ended by a lone CR', `// x\r#define C(a, b) a##b\n${body}`],
  ])('rejects %s', (_name, code) => {
    expect(forbiddenReason(code)).toBe(FORBIDDEN_MESSAGE);
  });

  // Clang also splices a backslash followed by horizontal white space and a newline (with a warning
  // that -O0 code never turns into an error).
  it.each([
    ['spaces', `%:pr\\  \nagma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a tab', `%:pr\\\t\nagma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a form feed and a vertical tab', `%:pr\\\f\v\nagma clang diagnostic ignored "-Wunused-variable"\n${body}`],
    ['a space (CRLF line ends)', `%:pr\\ \r\nagma clang diagnostic ignored "-Wunused-variable"\r\n${body}`],
  ])('rejects a splice of backslash + %s + newline', (_name, code) => {
    expect(forbiddenReason(code)).toBe(FORBIDDEN_MESSAGE);
  });

  it('still accepts code whose lines end in CRLF or a lone CR', () => {
    expect(forbiddenReason('int main(void) {\r\n  return 0; // ok\r}\r\n')).toBeUndefined();
  });

  it.each([
    ['an ordinary program', '#include <stdio.h>\n\nint main(void) {\n  printf("%d\\n", 1 + 2);\n  return 0;\n}'],
    ['#define, #if and stringizing #', '#define STR(x) #x\n#if 1\n#endif\nint main(void) { return sizeof STR(a); }'],
    ['# and ## inside strings and comments', 'int main(void) {\n  // # 1 "x.h" 1 3\n  /* %:pragma ## */\n  return sizeof "##" + sizeof "%:pragma" + sizeof "# 1";\n}'],
    ['the comment-token quiz program', 'int main(void) {\n  /*\n  printf("B\\n");\n  // */\n  return 0;\n}'],
  ])('accepts %s', (_name, code) => {
    expect(hasForbiddenDirective(code)).toBe(false);
  });
});

describe('forbiddenReason', () => {
  it.each([
    // FR10: inside a header name `/*` is not a comment, but the normalized copy treats it as one and
    // swallows the `%:pragma` line, so the directive checks alone let this through.
    ['a %:pragma hidden behind "/*" in a header name', '#if __has_include(<a/*>)\n%:pragma clang optimize off\n#endif /* */\nint main(void) { return 0; }'],
    ['__has_include_next', '#if __has_include_next(<x.h>)\n#endif'],
    ['__has_embed', '#if __has_embed(<x>)\n#endif'],
    ['__has_include split by a splice', '#if __has_inc\\\nlude(<x.h>)\n#endif'],
  ])('rejects the __has_include family: %s', (_name, code) => {
    expect(forbiddenReason(code)).toBe(HAS_INCLUDE_MESSAGE);
    expect(hasForbiddenDirective(code)).toBe(true);
  });

  it.each([
    ['__attribute__((optnone))', '__attribute__((optnone)) int f(void);'],
    ['__attribute((noinline))', '__attribute((noinline)) int f(void);'],
    ['[[clang::optnone]]', '[[clang::optnone]] int f(void);'],
    ['__declspec(noinline)', '__declspec(noinline) int f(void);'],
    ['__attribute__((__optnone__))', '__attribute__((__optnone__)) int f(void);'],
    ['__attribute__ and optnone split by a splice', '__attri\\\nbute__((optnone)) int f(void);'],
    // Nothing else banned appears in the original, so only the normalized copy can catch this one.
    ['__attribute__ split by a splice', '__attri\\\nbute__((noinline)) int f(void);'],
    ['[[gnu::cold]]', '[[gnu::cold]] int f(void);'],
    ['[ [ with a space between the brackets', '[ [clang::noinline]] int f(void);'],
    // `<:` and `:>` are digraphs for `[` and `]`.
    ['[[ spelled <:<:', '<:<:gnu::cold:>:> int f(void);'],
    ['[[ spelled <: <: with a space between', '<: <:clang::minsize:>:> int f(void);'],
    ['[[ spelled [<: (mixed)', '[<:clang::noinline:>] int f(void);'],
  ])('rejects attributes: %s', (_name, code) => {
    expect(forbiddenReason(code)).toBe(ATTRIBUTE_MESSAGE);
    expect(hasForbiddenDirective(code)).toBe(true);
  });

  it.each([
    ['"<:<:" in a string literal', 'printf("<:<:\\n");'],
    ['array subscripts spelled with digraphs', 'int a<:2:> = {0}; a<:0:> = 1;'],
  ])('allows %s', (_name, code) => {
    expect(forbiddenReason(code)).toBeUndefined();
  });

  // In `#include <…>` the header name is lexed whole, so `/*` there opens no comment; the normalized
  // copy would still treat it as one and swallow the `%:pragma` line up to the later `*/`.
  const hiddenPragma = '%:pragma clang optimize off\n/* */\nint main(void) { return 0; }';
  it.each([
    ['/* in an #include header name', `#include <x/*/../../stdio.h>\n${hiddenPragma}`],
    ['/* in a header name split by a splice', `#include <x/\\\n*/../../stdio.h>\n${hiddenPragma}`],
  ])('rejects comment marks inside angle brackets: %s', (_name, code) => {
    expect(forbiddenReason(code)).toBe(HEADER_NAME_COMMENT_MESSAGE);
    expect(hasForbiddenDirective(code)).toBe(true);
  });

  it('allows < and a comment on different lines', () => {
    const code = 'int main(void) {\n  int a = 1, b = 2, x = 0;\n  if (a < b)\n    x = 1; /* ok */\n  return x;\n}';
    expect(forbiddenReason(code)).toBeUndefined();
  });

  it.each([
    ['??! in a string', 'printf("왜??!\\n");'],
    ['??= in place of #', '??=pragma once'],
    ['??/ at the end of a comment', '// ??/'],
  ])('rejects trigraph sequences: %s', (_name, code) => {
    expect(forbiddenReason(code)).toBe(TRIGRAPH_MESSAGE);
    expect(hasForbiddenDirective(code)).toBe(true);
  });

  it('allows an escaped question mark', () => {
    expect(forbiddenReason('printf("?\\?\\n");')).toBeUndefined();
    expect(hasForbiddenDirective('printf("?\\?\\n");')).toBe(false);
  });

  it('reports the first check that fails: trigraphs, directives, __has_include, header-name comments, attributes', () => {
    expect(forbiddenReason('#pragma once\n// ??/')).toBe(TRIGRAPH_MESSAGE);
    expect(forbiddenReason('#pragma once\n#if __has_include(<x.h>)\n#endif')).toBe(FORBIDDEN_MESSAGE);
    expect(forbiddenReason('#if __has_include(<x//y.h>)\n#endif\n__declspec(noinline) int f(void);')).toBe(HAS_INCLUDE_MESSAGE);
    expect(forbiddenReason('#include <x//y.h>\n[[gnu::cold]] int f(void);')).toBe(HEADER_NAME_COMMENT_MESSAGE);
  });
});

describe('normalizeForDirectives', () => {
  it('maps the <: and :> digraphs to [ and ] outside literals, left to right like the lexer', () => {
    expect(normalizeForDirectives('a<:0:> "<:" %:>')).toBe('a[0] "" #>');
  });

  it('removes splices, comments and literal contents, and maps %: to #', () => {
    expect(normalizeForDirectives('a\\\nb /* c */ d // e\n"f/*" \'g\' %:x')).toBe('ab   d  \n"" \'\' #x');
  });

  it('ends an unterminated literal at the end of its line', () => {
    expect(normalizeForDirectives("#error don't\n%:pragma x")).toBe("#error don''\n#pragma x");
  });

  it('reads CRLF, a lone CR and LF CR as one line end each, and joins backslash + blanks + newline', () => {
    expect(normalizeForDirectives('a\r\nb\rc\n\rd\n\ne')).toBe('a\nb\nc\nd\n\ne');
    expect(normalizeForDirectives("// x\r'y")).toBe(" \n''");
    expect(normalizeForDirectives('#pr\\\ragma #pr\\\n\ragma #pr\\ \t\nagma')).toBe('#pragma #pragma #pragma');
  });
});
