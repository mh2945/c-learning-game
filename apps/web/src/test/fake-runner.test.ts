import { describe, expect, it } from 'vitest';
import { FAKE_COMPILER, FakeRunner, compileFailure, okResponse, runResult } from './fake-runner.ts';

// Later tasks build their run tests on this helper, so its own behaviour is pinned here.
describe('FakeRunner', () => {
  it('reports a healthy compiler until told otherwise', async () => {
    const runner = new FakeRunner();
    await expect(runner.health()).resolves.toEqual({ ok: true, compiler: FAKE_COMPILER });
    runner.setHealth({ ok: false, compiler: null });
    await expect(runner.health()).resolves.toEqual({ ok: false, compiler: null });
  });

  it('records each run and answers with the configured response', async () => {
    const runner = new FakeRunner();
    runner.respondWith((req) => okResponse([req.stdin ?? '']));
    await expect(runner.run({ code: 'x', stdin: 'echo' })).resolves.toEqual(okResponse(['echo']));
    const signal = new AbortController().signal;
    await runner.run({ code: 'y' }, { signal });
    expect(runner.calls).toEqual([{ req: { code: 'x', stdin: 'echo' } }, { req: { code: 'y' }, signal }]);
  });

  it('holds a deferred run until resolved', async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    let settled = false;
    const run = runner.run({ code: 'x' }).then((resp) => {
      settled = true;
      return resp;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    held.resolve(okResponse(['late']));
    await expect(run).resolves.toEqual(okResponse(['late']));
  });

  it('rejects with AbortError when the signal aborts, before or during the run', async () => {
    const runner = new FakeRunner();
    runner.deferNext();
    const controller = new AbortController();
    const running = runner.run({ code: 'x' }, { signal: controller.signal });
    controller.abort();
    await expect(running).rejects.toMatchObject({ name: 'AbortError' });
    await expect(runner.run({ code: 'y' }, { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('builds responses for the common cases', () => {
    expect(okResponse(['a\n', 'b\n'], { passed: [true, false], warnings: 1 })).toMatchObject({
      compile: { ok: true, diagnostics: [{ line: 1, severity: 'warning' }] },
      results: [
        { stdout: 'a\n', passed: true, outcome: 'ok' },
        { stdout: 'b\n', passed: false, outcome: 'ok' },
      ],
    });
    const diag = { line: 3, column: 1, severity: 'error' as const, message: 'oops' };
    expect(compileFailure([diag])).toMatchObject({ compile: { ok: false, diagnostics: [diag] }, results: [] });
    expect(runResult({ outcome: 'timeout' })).toMatchObject({ outcome: 'timeout', passed: null, stdout: '' });
  });
});
