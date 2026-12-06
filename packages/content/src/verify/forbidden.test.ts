import { describe, expect, it } from 'vitest';
import { hasForbiddenDirective, normalizeForDirectives } from './forbidden.ts';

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

  it.each([
    ['an ordinary program', '#include <stdio.h>\n\nint main(void) {\n  printf("%d\\n", 1 + 2);\n  return 0;\n}'],
    ['#define, #if and stringizing #', '#define STR(x) #x\n#if 1\n#endif\nint main(void) { return sizeof STR(a); }'],
    ['# and ## inside strings and comments', 'int main(void) {\n  // # 1 "x.h" 1 3\n  /* %:pragma ## */\n  return sizeof "##" + sizeof "%:pragma" + sizeof "# 1";\n}'],
    ['the comment-token quiz program', 'int main(void) {\n  /*\n  printf("B\\n");\n  // */\n  return 0;\n}'],
  ])('accepts %s', (_name, code) => {
    expect(hasForbiddenDirective(code)).toBe(false);
  });
});

describe('normalizeForDirectives', () => {
  it('removes splices, comments and literal contents, and maps %: to #', () => {
    expect(normalizeForDirectives('a\\\nb /* c */ d // e\n"f/*" \'g\' %:x')).toBe('ab   d  \n"" \'\' #x');
  });

  it('ends an unterminated literal at the end of its line', () => {
    expect(normalizeForDirectives("#error don't\n%:pragma x")).toBe("#error don''\n#pragma x");
  });
});
