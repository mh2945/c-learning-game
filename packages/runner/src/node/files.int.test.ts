import { fileMark } from '@clg/core';
import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// Programs of several files, through the real compiler and executor: they link, and every message names its file.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const program = (files: Record<string, string>): string =>
  Object.entries(files)
    .map(([name, text]) => `${fileMark(name)}\n${text}`)
    .join('');
const run = (files: Record<string, string>, stdin = '') => runner.run({ code: program(files), stdin });
const shown = async (files: Record<string, string>) =>
  (await run(files)).compile.diagnostics.map((d) => [d.file, d.line, d.severity, d.message.replace(/ \[-W.*/, '')]);

const HEADER = '#ifndef GATE_H\n#define GATE_H\nint unlock(int n);\nextern int count;\n#endif\n';
const GATE = '#include "gate.h"\nint count = 0;\nstatic int twice(int n) {\n    return 2 * n;\n}\nint unlock(int n) {\n    count++;\n    return twice(n);\n}\n';
const MAIN = '#include <stdio.h>\n#include "gate.h"\nint main(void) {\n    printf("%d ", unlock(4));\n    printf("%d\\n", count);\n    return 0;\n}\n';

describe('a program of several files', () => {
  it('compiles and links them together', async () => {
    const r = await run({ 'gate.h': HEADER, 'gate.c': GATE, 'main.c': MAIN });
    expect(r.compile).toMatchObject({ ok: true, diagnostics: [] });
    expect(r.results[0]).toMatchObject({ outcome: 'ok', stdout: '8 1\n' });
  });

  it.each(['O2', 'trap'] as const)('links at the level %s as well', async (optLevel) => {
    const r = await runner.run({ code: program({ 'gate.h': HEADER, 'gate.c': GATE, 'main.c': MAIN }), optLevel });
    expect(r.results[0]).toMatchObject({ outcome: 'ok', stdout: '8 1\n' });
  });

  it('names the file of an error, with its own line', async () => {
    expect(await shown({ 'gate.h': HEADER, 'gate.c': GATE.replace('count++;', 'count++'), 'main.c': MAIN })).toEqual([
      ['gate.c', 7, 'error', "expected ';' after expression"],
    ]);
  });

  it('names a header, once for all files that include it', async () => {
    const files = { 'gate.h': HEADER.replace('unlock(int n);', 'unlock(int n)'), 'gate.c': GATE, 'main.c': MAIN };
    expect(await shown(files)).toEqual([['gate.h', 3, 'error', "expected ';' after top level declarator"]]);
    const warned = { 'gate.h': 'static int spare(void) { return 1; }\n', 'gate.c': '#include "gate.h"\n', 'main.c': '#include "gate.h"\nint main(void) { return 0; }\n' };
    expect(await shown(warned)).toEqual([['gate.h', 1, 'warning', "unused function 'spare'"]]);
  });

  it('tells of a header that is not there', async () => {
    const files = { 'gate.h': HEADER, 'gate.c': GATE, 'main.c': MAIN.replace('"gate.h"', '"gates.h"') };
    const [d] = (await run(files)).compile.diagnostics;
    expect(d).toMatchObject({ file: 'main.c', line: 2, severity: 'error', hint: expect.stringContaining('헤더') });
  });

  it('tells which files define a name twice', async () => {
    const files = { 'gate.h': 'int count = 0;\n', 'gate.c': '#include "gate.h"\nint unlock(void) { return count; }\n', 'main.c': '#include "gate.h"\nint unlock(void);\nint main(void) { return unlock(); }\n' };
    const { compile } = await run(files);
    expect(compile.ok).toBe(false);
    expect(compile.diagnostics).toEqual([
      { line: 0, column: 0, severity: 'error', message: 'duplicate symbol: count (gate.c, main.c)', hint: expect.stringMatching(/두 파일.*extern/) },
    ]);
  });

  it('tells which file calls a function nobody defines', async () => {
    const [d] = (await run({ 'gate.h': 'int unlock(int n);\n', 'main.c': '#include "gate.h"\nint main(void) { return unlock(1); }\n' })).compile.diagnostics;
    expect(d).toMatchObject({ file: 'main.c', line: 0, severity: 'error', message: 'undefined symbol: unlock' });
  });

  it('warns when a declaration and the definition in another file differ', async () => {
    const r = await run({ 'gate.c': 'double half(double n) { return n / 2; }\n', 'main.c': 'int half(int n);\nint main(void) { return half(2); }\n' });
    expect(r.compile.diagnostics).toEqual([
      { line: 0, column: 0, severity: 'warning', message: 'function signature mismatch: half (main.c, gate.c)', hint: expect.stringContaining('선언과 정의') },
    ]);
  });

  it('explains the notes about a header without a guard', async () => {
    const files = { 'gate.h': 'struct Gate { int n; };\n', 'main.c': '#include "gate.h"\n#include "gate.h"\nint main(void) { struct Gate g = {0}; return g.n; }\n' };
    const diagnostics = (await run(files)).compile.diagnostics;
    expect(diagnostics[0]).toMatchObject({ file: 'gate.h', line: 1, severity: 'error' });
    for (const d of diagnostics) expect(d.hint, d.message).toMatch(/[가-힣]/);
  });

  it.each([
    [
      'an index out of range',
      { 'gate.c': 'int pick(const int *a, int i) {\n    return a[i];\n}\n', 'main.c': '#include <stdio.h>\nint pick(const int *a, int i);\nint main(void) {\n    int a[3] = {1, 2, 3};\n    printf("%d\\n", pick(a, 5));\n    return 0;\n}\n' },
      /^배열 범위 초과: gate\.c의 2번째 줄에서 /,
    ],
    [
      'an overflow in main.c',
      { 'gate.c': 'int top(void) {\n    return 2147483647;\n}\n', 'main.c': '#include <stdio.h>\nint top(void);\nint main(void) {\n    printf("%d\\n", top() + 1);\n    return 0;\n}\n' },
      /^정수 오버플로: main\.c의 4번째 줄에서 /,
    ],
    [
      'an overflow in a header',
      { 'gate.h': 'static inline int more(int n) {\n    return n + 1;\n}\n', 'main.c': '#include <stdio.h>\n#include "gate.h"\nint main(void) {\n    printf("%d\\n", more(2147483647));\n    return 0;\n}\n' },
      /^정수 오버플로: gate\.h의 2번째 줄에서 /,
    ],
    [
      'a call through NULL',
      { 'gate.c': 'int call(int (*move)(void)) {\n    return move();\n}\n', 'main.c': 'int call(int (*move)(void));\nint main(void) {\n    return call(0);\n}\n' },
      /^잘못된 함수 포인터: gate\.c의 2번째 줄에서 /,
    ],
  ])('names the file where a program stopped: %s', async (_what, files, reason) => {
    const r = await run(files);
    expect(r.results[0]).toMatchObject({ outcome: 'crash', crashReason: expect.stringMatching(reason) });
  });

  it('names the file that took memory and never gave it back', async () => {
    const r = await run({ 'gate.c': '#include <stdlib.h>\nint *make(void) {\n    return malloc(4);\n}\n', 'main.c': 'int *make(void);\nint main(void) {\n    return make() == 0;\n}\n' });
    expect(r.results[0]?.leak).toMatch(/gate\.c의 3번째 줄에서 할당받은 4바이트/);
  });

  it('says no file name in a program of one file', async () => {
    const r = await runner.run({ code: '#include <stdio.h>\nint main(void) {\n    int a[2] = {1, 2};\n    int i = 2;\n    printf("%d\\n", a[i]);\n    return 0\n}\n' });
    expect(r.compile.diagnostics.length).toBeGreaterThan(0);
    for (const d of r.compile.diagnostics) expect(d).not.toHaveProperty('file');
  });

  it('names the file of an assert that failed', async () => {
    const gate = '#include <assert.h>\nint unlock(int n) {\n    assert(n > 0);\n    return n;\n}\n';
    const main = 'int unlock(int n);\nint main(void) {\n    return unlock(0);\n}\n';
    const r = await run({ 'gate.c': gate, 'main.c': main });
    expect(r.results[0]?.crashReason).toMatch(/^assert 실패: gate\.c의 3번째 줄에 적은 조건이 거짓입니다\. 그 조건은 n > 0입니다\./);
  });
});
