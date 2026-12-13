import { describe, it, expect } from 'vitest';
import { judgeMission, suppressesDiagnostics } from './mission.ts';
import type { SourceRule } from './schema/content.ts';
import type { Diagnostic, RunResponse, TestRunResult } from './schema/run.ts';

function result(passed: boolean | null): TestRunResult {
  return { passed, stdout: '', stderr: '', exitCode: 0, outcome: 'ok', durationMs: 1 };
}

function resp(results: (boolean | null)[], diagnostics: Diagnostic[] = [], compileOk = true): RunResponse {
  return { compile: { ok: compileOk, diagnostics, durationMs: 1 }, results: results.map(result) };
}

const diag = (severity: Diagnostic['severity']): Diagnostic => ({ line: 1, column: 1, severity, message: 'm' });

describe('judgeMission', () => {
  const mission = (tests: number, rules: SourceRule[] = []) => ({
    tests: Array.from({ length: tests }, () => ({ stdin: '', expected: '', visible: true, mode: 'lenient' as const })),
    rules,
  });
  const SHIFT: SourceRule = { text: '마스크는 `<<`로 만듭니다.', uses: ['<<'] };

  it('passes cleanly when all tests pass without warnings', () => {
    expect(judgeMission(resp([true, true, true]), mission(3), '')).toEqual({ passed: true, clean: true, unmet: [], testsPassed: true });
  });
  it('holds a rule about memory against what the runs left, whatever the code says', () => {
    const FREES: SourceRule = { text: '빌린 메모리는 모두 돌려줍니다.', freesAll: true };
    const tidy = resp([true, true]);
    expect(judgeMission(tidy, mission(2, [FREES]), 'x')).toEqual({ passed: true, clean: true, unmet: [], testsPassed: true });
    const leaking = resp([true, true]);
    leaking.results[1]!.leak = '돌려주지 않은 메모리: x';
    expect(judgeMission(leaking, mission(2, [SHIFT, FREES]), 'x << 1')).toEqual({
      passed: false,
      clean: false,
      unmet: [FREES],
      testsPassed: true,
    });
    expect(judgeMission(leaking, mission(2, [FREES, SHIFT]), 'x').unmet).toEqual([FREES, SHIFT]);
    expect(judgeMission(leaking, mission(2, [SHIFT]), 'x << 1').passed).toBe(true);
  });
  it('is not clean with a warning', () => {
    expect(judgeMission(resp([true, true, true], [diag('warning')]), mission(3), '')).toEqual({
      passed: true,
      clean: false,
      unmet: [],
      testsPassed: true,
    });
  });
  it('stays clean with only notes', () => {
    expect(judgeMission(resp([true], [diag('note')]), mission(1), '').clean).toBe(true);
  });
  it('fails when a test fails', () => {
    expect(judgeMission(resp([true, false, true]), mission(3), '')).toEqual({
      passed: false,
      clean: false,
      unmet: [],
      testsPassed: false,
    });
  });
  it('fails when a test result is null', () => {
    expect(judgeMission(resp([true, null, true]), mission(3), '').passed).toBe(false);
  });
  it('fails when compile failed', () => {
    expect(judgeMission(resp([true], [], false), mission(1), '').passed).toBe(false);
  });
  it('does not pass a mission without tests', () => {
    expect(judgeMission(resp([]), mission(0), '').passed).toBe(false);
  });
  it('fails when fewer results than tests', () => {
    expect(judgeMission(resp([true, true]), mission(3), '').passed).toBe(false);
  });
  it('fails code that prints the right output but breaks a rule, and says which', () => {
    expect(judgeMission(resp([true]), mission(1, [SHIFT]), 'puts("16");')).toEqual({
      passed: false,
      clean: false,
      unmet: [SHIFT],
      testsPassed: true,
    });
    expect(judgeMission(resp([true]), mission(1, [SHIFT]), 'printf("%d\\n", 1 << 4);').passed).toBe(true);
  });
});

describe('suppressesDiagnostics', () => {
  const body = 'int main(void) {\n  int unused = 3;\n  return 0;\n}\n';
  const W = '"clang diagnostic ignored \\"-Wunused-variable\\""';

  it.each([
    '#pragma clang diagnostic ignored "-Weverything"',
    '  #  pragma GCC diagnostic ignored "-Wall"',
    '_Pragma("clang diagnostic ignored \\"-Wunused\\"")',
    '# 1 "x.h" 1 3',
    '#line 10',
    '#pragma clang system_header',
  ])('is true for %s', (directive) => {
    expect(suppressesDiagnostics(directive)).toBe(true);
    expect(suppressesDiagnostics(`#include <stdio.h>\n${directive}\n${body}`)).toBe(true);
  });

  it.each([
    ['#pragma once', '#pragma once'],
    ['a pragma in a line comment', '// #pragma clang diagnostic'],
    ['a hello program', '#include <stdio.h>\n\nint main(void) {\n  printf("hello\\n");\n  return 0;\n}\n'],
    ['#define, #if and stringizing #', '#define STR(x) #x\n#if 1\n#endif\nint main(void) { return sizeof STR(a); }'],
    [
      '# and ## inside strings and comments',
      'int main(void) {\n  // # 1 "x.h" 1 3\n  /* %:pragma ## */\n  return sizeof "##" + sizeof "%:pragma" + sizeof "# 1";\n}',
    ],
    ['< and a comment on different lines', 'int main(void) {\n  int a = 1, b = 2;\n  if (a < b)\n    a = b; /* ok */\n  return a > 0;\n}'],
    ['?\\? and %: in a string', 'printf("?\\?= %:d\\n");'],
    ['a hello program with CRLF line ends', '#include <stdio.h>\r\n\r\nint main(void) {\r\n  printf("hello\\n");\r\n  return 0;\r\n}\r\n'],
  ])('is false for %s', (_name, code) => {
    expect(suppressesDiagnostics(code)).toBe(false);
  });

  // The forms below get past a plain line-start regex; each still switches a warning off in clang.
  it.each([
    ['the %: digraph', `%:pragma clang diagnostic ignored "-Wall"\n${body}`],
    ['a comment between # and pragma', `#/**/pragma clang diagnostic ignored "-Wall"\n${body}`],
    ['a multi-line comment between # and pragma', `#/*\n*/pragma clang diagnostic ignored "-Wall"\n${body}`],
    ['a line splice inside pragma', `#pra\\\ngma clang diagnostic ignored "-Wall"\n${body}`],
    ['a line splice with CRLF', `#pra\\\r\ngma clang diagnostic ignored "-Wall"\r\n${body}`],
    ['a comment between pragma and its namespace', `#pragma /* x */ GCC /* y */ diagnostic ignored "-Wall"\n${body}`],
    ['a GNU line marker spelled %:', `%: 1 "x.h" 1 3\n${body}`],
    ['_Pragma split by a splice', `_Pra\\\ngma(${W})\n${body}`],
    ['_Pragma with its parenthesis from a macro', `#define LP (\n_Pragma LP ${W})\n${body}`],
    ['_Pragma built by token pasting', `#define CAT(a, b) a##b\nCAT(_Pra, gma)(${W})\n${body}`],
    ['_Pragma built by %:%: pasting', `#define CAT(a, b) a%:%:b\nCAT(_Pra, gma)(${W})\n${body}`],
    [
      '%:pragma between a "/*" and a "*/" string',
      `const char *a = "/*";\n%:pragma clang diagnostic ignored "-Wall"\nconst char *b = "*/";\n${body}`,
    ],
    [
      "%:pragma between two '\"' characters",
      `const char c = '"';\n%:pragma clang diagnostic ignored "-Wall"\nconst char d = '"';\n${body}`,
    ],
    ['the ??= trigraph in place of #', `??=pragma clang diagnostic ignored "-Wall"\n${body}`],
  ])('catches %s', (_name, code) => {
    expect(suppressesDiagnostics(code)).toBe(true);
  });

  // Clang ends a line at a lone \r and at \n\r as well as at \n and \r\n, and splices \ before any of them.
  it.each([
    ['%:pragma after a // comment ended by a lone CR', '// x\r%:pragma clang diagnostic ignored "-Wall"\rint main(void){return 0;}'],
    ['#/**/pragma after a // comment ended by a lone CR', '// x\r#/**/pragma clang diagnostic ignored "-Wall"\rint main(void){return 0;}'],
    ['a splice of backslash and a lone CR', '#pra\\\rgma clang diagnostic ignored "-Wall"'],
    ['a splice of backslash and LF CR', '#pra\\\n\rgma clang diagnostic ignored "-Wall"'],
  ])('catches %s', (_name, code) => {
    expect(suppressesDiagnostics(code)).toBe(true);
  });

  // Inside a header name `<…>`, `/*` opens no comment, so comment stripping would swallow a later line.
  it.each([
    ['__has_include', '#if __has_include(<a/*>)\n%:pragma clang diagnostic ignored "-Wall"\n#endif /* */\nint main(void) { return 0; }'],
    ['__has_include_next', '#if __has_include_next(<x.h>)\n#endif\nint main(void) { return 0; }'],
    ['__has_embed', '#if __has_embed(<x>)\n#endif\nint main(void) { return 0; }'],
    ['__has_include split by a splice', '#if __has_inc\\\nlude(<x.h>)\n#endif\nint main(void) { return 0; }'],
    ['/* in an #include header name', '#include <x/*/../../stdio.h>\n%:pragma clang diagnostic ignored "-Wall"\n/* */\nint main(void) { return 0; }'],
    ['/* in a header name split by a splice', '#include <x/\\\n*/../../stdio.h>\n%:pragma clang diagnostic ignored "-Wall"\n/* */\nint main(void) { return 0; }'],
    ['/* in an #include with the pragma after it', '#include <x/*/../../stdio.h>\n%:pragma clang diagnostic ignored "-Wall"\nint main(void) { return 0; }'],
    ['// in a %:include header name', '%:include <a//b>\nint main(void) { return 0; }'],
    ['/* in a header name of a directive split by a splice', '#inc\\\nlude <x/*/y>\nint main(void) { return 0; }'],
    ['/* in a __has_include header name alone', '#if __has_include(<a/*>)'],
    [
      'a comment before the # of the directive',
      '/**/#include <x/*/../../stdio.h>\n%:pragma clang diagnostic ignored "-Wall"\nint main(void) { return 0; }',
    ],
    [
      'a directive after a comment that began on an earlier line',
      '/* a\n b */ #include <x/*/../../stdio.h>\n%:pragma clang diagnostic ignored "-Wall"\nint main(void) { return 0; }',
    ],
  ])('treats header-name tricks as suppressing: %s', (_name, code) => {
    expect(suppressesDiagnostics(code)).toBe(true);
  });

  // A header name exists only on a directive line, so `<`, a comment and `>` elsewhere are ordinary code.
  it.each([
    [
      '// a -> b after a comparison',
      '#include <stdio.h>\n\nint main(void) {\n  int a = 1, b = 2, x = 0;\n  if (a < b) x = 1; // a -> b\n  printf("%d\\n", x);\n  return 0;\n}\n',
    ],
    ['/* a > b */ after a comparison', 'int main(void) { return 1 < 2 /* a > b */; }'],
    ['// between < and > on one line', 'int main(void) {\n  int a = 1, b = 2;\n  if (a < b) // a > b never\n    a = b;\n  return 0;\n}'],
  ])('keeps the clean bonus for comments between < and > outside directives: %s', (_name, code) => {
    expect(suppressesDiagnostics(code)).toBe(false);
  });

  // Submit runs this check on the main thread, so learner code within the 32000-char cap must never make
  // a pattern backtrack: a line of adjacent block comments, or a long run of blank lines.
  const { performance } = globalThis as unknown as { performance: { now(): number } };
  it.each([
    ['40 adjacent block comments on one line', `int main(void) {\n  ${'/**/ '.repeat(40)}\n  return 0;\n}\n`],
    ['30000 newlines', `int main(void) {${'\n'.repeat(30000)}return 0; }`],
  ])('answers within 50 ms for %s', (_name, code) => {
    // The quickest of a few: a busy machine can hold up any one of them, a pattern that backtracks is slow each time.
    const took = Array.from({ length: 5 }, () => {
      const started = performance.now();
      expect(suppressesDiagnostics(code)).toBe(false);
      return performance.now() - started;
    });
    expect(Math.min(...took)).toBeLessThan(50);
  });

  it('still reads a directive after several comments on its line', () => {
    expect(suppressesDiagnostics('/* a */ /* b */ #include <x/*/y>\nint main(void) { return 0; }')).toBe(true);
    expect(suppressesDiagnostics('/* a\n b */ /* c */ #include <x/*/y>\nint main(void) { return 0; }')).toBe(true);
  });
});
