import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

const HELLO = '#include <stdio.h>\nint main(void){ puts("hello"); return 0; }\n';

const runner = createNodeRunner();
afterAll(() => runner.dispose());

describe('createNodeRunner (real worker_threads + clang)', () => {
  it('compiles and grades hello world', async () => {
    const res = await runner.run({ code: HELLO, tests: [{ stdin: '', expected: 'hello', mode: 'lenient' }] });
    expect(res.compile.ok).toBe(true);
    expect(res.results).toEqual([
      { passed: true, outcome: 'ok', stdout: 'hello\n', stderr: '', exitCode: 0, durationMs: expect.any(Number) },
    ]);
  });

  it('times out an infinite loop, then runs the next program on a fresh executor', async () => {
    const started = performance.now();
    const res = await runner.run({ code: 'int main(void){ for(;;){} }\n' });
    const elapsed = performance.now() - started;
    expect(res.results).toEqual([
      { passed: null, outcome: 'timeout', stdout: '', stderr: '', exitCode: null, durationMs: expect.any(Number) },
    ]);
    expect(elapsed).toBeGreaterThanOrEqual(1_900);
    expect(elapsed).toBeLessThanOrEqual(5_000);

    const again = await runner.run({ code: HELLO });
    expect(again.results).toMatchObject([{ outcome: 'ok', stdout: 'hello\n', exitCode: 0 }]);
  });

  it('reports a misspelled main as a compile error instead of running it', async () => {
    const res = await runner.run({
      code: '#include <stdio.h>\nint mian(void){ puts("hello"); return 0; }\n',
      tests: [{ stdin: '', expected: 'hello', mode: 'lenient' }],
    });
    expect(res.compile.ok).toBe(false);
    expect(res.compile.diagnostics).toContainEqual(
      expect.objectContaining({ message: 'undefined symbol: main', hint: expect.stringContaining('main 함수가 없습니다') }),
    );
    expect(res.results).toEqual([]);
  });

  // The C library reads and writes through functions with these names, so a program's own would take their place.
  const ASKS = 'if(scanf("%d",&a)!=1)return 1; printf("%d %.1f\\n",';
  it.each([
    ['a function', `int read(int *p){return *p+1;}\nint writev(void){return 2;}\nint main(void){int a=0; ${ASKS}read(&a)+writev(),0.5);}`, '8 0.5\n'],
    ['a static function', `static int read(int *p){return *p+1;}\nint main(void){int a=0; ${ASKS}read(&a),0.5);}`, '6 0.5\n'],
    ['a local variable', `int main(void){int a=0; int read=3; ${ASKS}read+a,0.5);}`, '8 0.5\n'],
    ['a global variable', `int read=3;\nint main(void){int a=0; ${ASKS}read+a,0.5);}`, '8 0.5\n'],
  ])('keeps the C library whole when %s is named read', async (_what, code, stdout) => {
    for (const optLevel of ['O0', 'O2', 'trap'] as const) {
      const res = await runner.run({ code: `#include <stdio.h>\n${code}\n`, stdin: '5', optLevel });
      expect(res.compile).toMatchObject({ ok: true, diagnostics: [] });
      expect(res.results).toMatchObject([{ outcome: 'ok', stdout }]);
    }
  });

  it('reports the bundled compiler version', async () => {
    await expect(runner.health()).resolves.toEqual({ ok: true, compiler: 'clang 22.0.0-git20695-13' });
  });
});
