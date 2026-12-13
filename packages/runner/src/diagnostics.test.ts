import { describe, expect, it } from 'vitest';
import { hintFor } from './hints.ts';
import { diagnostic, parseDiagnostics } from './diagnostics.ts';

describe('parseDiagnostics', () => {
  it('parses an error and drops snippet, caret and summary lines', () => {
    const stderr =
      "main.c:2:27: error: expected ';' after expression\n    2 |   printf(\"hi\")\n      |   ^\n1 error generated.\n";
    const out = parseDiagnostics(stderr, false);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ line: 2, column: 27, severity: 'error' });
    expect(out[0]?.hint).toBeTruthy();
  });

  it('keeps order and severity of warnings and notes', () => {
    const stderr = [
      'main.c:3:7: warning: unused variable \'x\' [-Wunused-variable]',
      '    3 |   int x = 1;',
      '      |       ^',
      'main.c:1:1: note: declared here',
      'main.c:5:3: fatal error: \'foo.h\' file not found',
      '1 warning generated.',
    ].join('\n');
    const out = parseDiagnostics(stderr, true);
    expect(out.map((d) => d.severity)).toEqual(['warning', 'note', 'error']);
    expect(out.map((d) => d.line)).toEqual([3, 1, 5]);
    expect(out[0]?.message).toBe("unused variable 'x' [-Wunused-variable]");
    expect(out[0]?.hint).toBeTruthy();
  });

  it('parses a wasm-ld undefined symbol as a line 0 error', () => {
    const stderr =
      'wasm-ld: error: /tmp/main-1a.o: undefined symbol: system\nclang: error: linker command failed\n';
    const out = parseDiagnostics(stderr, false);
    expect(out[0]).toMatchObject({ line: 0, column: 0, severity: 'error', message: 'undefined symbol: system' });
    expect(out[0]?.hint).toBeTruthy();
  });

  it('creates a fallback error when compile failed without parsed errors', () => {
    const out = parseDiagnostics('', false);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ line: 0, severity: 'error', message: '컴파일에 실패했습니다.' });
  });

  it('uses the first non-empty stderr line for the fallback', () => {
    const out = parseDiagnostics('\nsomething odd\nmore\n', false);
    expect(out[0]?.message).toBe('something odd');
  });

  it('adds no fallback when compile succeeded', () => {
    expect(parseDiagnostics('', true)).toEqual([]);
  });

  it('omits the hint property for unknown messages', () => {
    const out = parseDiagnostics('main.c:1:1: error: some brand new problem\n', false);
    expect(out[0]).toBeDefined();
    expect('hint' in (out[0] as object)).toBe(false);
  });

  it('keeps at most 100 diagnostics', () => {
    const stderr = Array.from({ length: 101 }, (_, i) => `main.c:${i + 1}:1: warning: x [-W#pragma-messages]`).join('\n');
    const out = parseDiagnostics(stderr, true);
    expect(out).toHaveLength(100);
    expect(out[99]?.line).toBe(100);
  });

  it('keeps an error that comes after the first 100 diagnostics of a failed compile', () => {
    const warnings = Array.from({ length: 150 }, (_, i) => `main.c:${i + 1}:1: warning: x [-W#pragma-messages]`);
    const stderr = [...warnings, "main.c:200:3: error: expected ';' after expression", '1 error generated.'].join('\n');
    const out = parseDiagnostics(stderr, false);
    expect(out).toHaveLength(100);
    expect(out.filter((d) => d.severity === 'error')).toEqual([
      expect.objectContaining({ line: 200, column: 3, message: "expected ';' after expression" }),
    ]);
  });

  it('cuts each message to 500 characters', () => {
    const long = 'y'.repeat(600);
    const out = parseDiagnostics(`main.c:1:1: warning: ${long}\nwasm-ld: error: undefined symbol: ${long}\n`, false);
    expect(out.map((d) => d.message.length)).toEqual([500, 500]);
    expect(parseDiagnostics(`\n${long}\n`, false)[0]?.message.length).toBe(500);
  });

  it('does not cut a message inside a surrogate pair', () => {
    const message = `${'y'.repeat(499)}😀`;
    const out = parseDiagnostics(`main.c:1:1: warning: ${message}\n`, true);
    expect(out[0]?.message).toBe('y'.repeat(499));
  });
});

describe('parseDiagnostics for several files', () => {
  it('names the files, and says the same thing once', () => {
    const twice = './gate.h:3:5: warning: unused function \'spare\' [-Wunused-function]\n';
    const out = parseDiagnostics(`In file included from gate.c:1:\n${twice}gate.c:4:1: error: odd\nIn file included from main.c:1:\n${twice}`, false, { several: true });
    expect(out.map((d) => [d.file, d.line, d.severity])).toEqual([['gate.h', 3, 'warning'], ['gate.c', 4, 'error']]);
  });

  it('leaves out the symbols the checks put in', () => {
    const stderr = 'wasm-ld: error: duplicate symbol: __odr_asan_gen_count\n>>> defined in /tmp/gate-62bf3f.o\n>>> defined in /tmp/main-a6b4e4.o\nwasm-ld: error: duplicate symbol: count\n>>> defined in /tmp/gate-62bf3f.o\n>>> defined in /tmp/main-a6b4e4.o\n';
    expect(parseDiagnostics(stderr, false, { several: true }).map((d) => d.message)).toEqual(['duplicate symbol: count (gate.c, main.c)']);
  });

  it('keeps quiet about other files in a program of one file', () => {
    expect(parseDiagnostics('./clg-names.h:1:1: warning: odd\nmain.c:2:1: warning: even\n', true).map((d) => d.message)).toEqual(['even']);
  });
});

describe('parseDiagnostics with the source', () => {
  const says = (column: number, message: string): string => `main.cpp:1:${column}: error: ${message}\n`;
  const operands = "invalid operands to binary expression ('std::ostream' and 'int')";
  const hintOf = (text: string, column: number, message = operands): string | undefined =>
    parseDiagnostics(says(column, message), false, { language: 'cpp', sources: [{ name: 'main.cpp', text }] })[0]?.hint;

  it('reads the operator the compiler points at, whose column counts bytes', () => {
    expect(hintOf('std::cout << "값" << a > b;', 25)).toContain('괄호로 묶으십시오');
    expect(hintOf('std::cout << "값" << a << b;', 25)).toContain('operator<<를 정의하십시오');
  });

  it('gives the general hint for a place that is not in the source', () => {
    for (const column of [0, 999]) expect(hintOf('std::cout << a;', column)).toContain('operator<<를 정의하십시오');
    expect(parseDiagnostics(says(3, operands), false, { language: 'cpp' })[0]?.hint).toContain('operator<<를 정의하십시오');
  });

  it('is not held up by a program of nothing but classes', () => {
    const started = performance.now();
    hintOf('struct a{'.repeat(3500), 1, "use of undeclared identifier 'hp'");
    hintOf('struct a '.repeat(3500), 1, "use of undeclared identifier 'hp'");
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('is not held up by one long line', () => {
    const text = '<'.repeat(31_000);
    const started = performance.now();
    hintOf(text, 30_000, 'reference to overloaded function could not be resolved; did you mean to call it?');
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe('diagnostic', () => {
  it('builds a diagnostic with its hint', () => {
    expect(diagnostic(0, 0, 'error', 'undefined symbol: main')).toEqual({
      line: 0,
      column: 0,
      severity: 'error',
      message: 'undefined symbol: main',
      hint: hintFor('undefined symbol: main'),
    });
  });
});

describe('hintFor', () => {
  it('distinguishes missing main from other undefined symbols', () => {
    const a = hintFor('undefined symbol: main');
    const b = hintFor('undefined symbol: system');
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it('returns undefined for unknown messages', () => {
    expect(hintFor('zzz nothing')).toBeUndefined();
  });

  // Messages below are copied from clang 22 / wasm-ld output for the programs in the comments.
  it('explains an undefined symbol as either a declared-but-undefined function or one the environment lacks', () => {
    // int add(int, int); int main(void){ return add(1, 2); }
    const hint = hintFor('undefined symbol: add');
    expect(hint).toMatch(/정의/);
    expect(hint).toMatch(/system/);
  });

  it('asks to check the spelling and the header for an undeclared function', () => {
    // prinft("hi\n");
    const hint = hintFor(
      "call to undeclared function 'prinft'; ISO C99 and later do not support implicit function declarations [-Wimplicit-function-declaration]",
    );
    expect(hint).toMatch(/철자/);
    expect(hint).toMatch(/prinft/);
    expect(hint).toMatch(/헤더/);
    // From chapter 9 on, the usual cause is a function defined below its call.
    expect(hint).toMatch(/부르는 곳보다 위에 원형이나 정의/);
  });

  it('asks to check the spelling and the header for an undeclared identifier', () => {
    const hint = hintFor("use of undeclared identifier 'cnt'");
    expect(hint).toMatch(/철자/);
    expect(hint).toMatch(/헤더/);
  });

  it("explains 'main' must return 'int'", () => {
    // void main(void){ }
    expect(hintFor("'main' must return 'int'")).toMatch(/int main/);
  });

  it.each([
    "format specifies type 'int *' but the argument has type 'int' [-Wformat]",
    "format specifies type 'float *' but the argument has type 'double' [-Wformat]",
    "format specifies type 'double *' but the argument has type 'double' [-Wformat]",
  ])('suggests & for scanf when a pointer is expected: %s', (message) => {
    expect(hintFor(message)).toMatch(/&/);
  });

  it.each([
    // printf("%s", n) and scanf("%c", c) read the same, so no & advice for char *.
    "format specifies type 'char *' but the argument has type 'int' [-Wformat]",
    "format specifies type 'int' but the argument has type 'char *' [-Wformat]",
  ])('keeps the general format hint without & advice: %s', (message) => {
    expect(hintFor(message)).toBe('printf나 scanf의 서식 지정자와 인자의 자료형이 맞지 않습니다.');
  });

  it('writes each new or changed hint as one 합니다체 sentence', () => {
    const messages = [
      'undefined symbol: add',
      "call to undeclared function 'prinft'; ISO C99 and later do not support implicit function declarations",
      "use of undeclared identifier 'cnt'",
      "'main' must return 'int'",
      "format specifies type 'int *' but the argument has type 'int' [-Wformat]",
    ];
    for (const message of messages) {
      const hint = hintFor(message) ?? '';
      expect(hint).toMatch(/(니다|십시오)\.$/);
      expect(hint.match(/\.(\s|$)/g)).toHaveLength(1);
    }
  });
});
