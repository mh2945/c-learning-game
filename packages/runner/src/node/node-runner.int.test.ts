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

  it('reports the bundled compiler version', async () => {
    await expect(runner.health()).resolves.toEqual({ ok: true, compiler: 'clang 22.0.0-git20695-13' });
  });
});
