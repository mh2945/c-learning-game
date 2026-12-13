import { runResponseSchema, type AbortSignalLike, type RunRequest } from '@clg/core';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import type { ExecResult } from './execute.ts';
import { WasmCodeRunner, isCompilerFailure, isExecutorFailure } from './host.ts';
import type {
  FromCompiler,
  FromExecutor,
  ToCompiler,
  ToExecutor,
  WorkerFactory,
  WorkerPort,
} from './protocol.ts';

type CompileMsg = Extract<ToCompiler, { type: 'compile' }>;
type VersionMsg = Extract<ToCompiler, { type: 'version' }>;
type Test = NonNullable<RunRequest['tests']>[number];

// A scripted worker: `respond` returns the reply to deliver (asynchronously), or undefined to stay silent.
class FakePort implements WorkerPort {
  readonly sent: unknown[] = [];
  terminateCalls = 0;
  readonly #respond: (msg: unknown, port: FakePort) => unknown;
  #onMessage: ((msg: unknown) => void) | undefined;
  #onError: ((err: Error) => void) | undefined;

  constructor(respond: (msg: unknown, port: FakePort) => unknown) {
    this.#respond = respond;
  }

  postMessage(msg: unknown): void {
    this.sent.push(msg);
    const reply = this.#respond(msg, this);
    if (reply !== undefined) void Promise.resolve().then(() => this.emit(reply));
  }
  onMessage(cb: (msg: unknown) => void): void {
    this.#onMessage = cb;
  }
  onError(cb: (err: Error) => void): void {
    this.#onError = cb;
  }
  terminate(): void {
    this.terminateCalls++;
  }
  emit(msg: unknown): void {
    this.#onMessage?.(msg);
  }
  fail(err: Error): void {
    this.#onError?.(err);
  }
}

const WASM = new Uint8Array([0x00, 0x61, 0x73, 0x6d]);

function compiledOk(id: number): FromCompiler {
  return { type: 'compiled', id, output: { ok: true, wasm: WASM, diagnostics: [], durationMs: 1 } };
}

function executed(id: number, result: Partial<ExecResult> = {}): FromExecutor {
  return {
    type: 'executed',
    id,
    result: { outcome: 'ok', stdout: '', stderr: '', exitCode: 0, durationMs: 1, ...result },
  };
}

class FakeFactory implements WorkerFactory {
  readonly compilers: FakePort[] = [];
  readonly executors: FakePort[] = [];
  onCompile: (msg: CompileMsg, port: FakePort) => FromCompiler | undefined = (msg) => compiledOk(msg.id);
  onVersion: (msg: VersionMsg, port: FakePort) => FromCompiler | undefined = (msg) => ({
    type: 'version',
    id: msg.id,
    version: 'clang test',
  });
  onExec: (msg: ToExecutor, port: FakePort) => FromExecutor | undefined = (msg) =>
    executed(msg.id, { stdout: 'hello \n' });

  compiler(): WorkerPort {
    const port = new FakePort((raw, p) => {
      const msg = raw as ToCompiler;
      return msg.type === 'compile' ? this.onCompile(msg, p) : this.onVersion(msg, p);
    });
    this.compilers.push(port);
    return port;
  }
  executor(): WorkerPort {
    const port = new FakePort((raw, p) => this.onExec(raw as ToExecutor, p));
    this.executors.push(port);
    return port;
  }

  compileMessages(): CompileMsg[] {
    return this.compilers.flatMap((p) => p.sent as ToCompiler[]).filter((m) => m.type === 'compile');
  }
  execMessages(): ToExecutor[] {
    return this.executors.flatMap((p) => p.sent as ToExecutor[]);
  }
}

function testCase(expected: string, mode: Test['mode'] = 'lenient', stdin = ''): Test {
  return { stdin, expected, mode };
}

const timedOut = { outcome: 'timeout', stdout: '', stderr: '', exitCode: null } as const;
const CODE = 'int main(void){return 0;}';
const flush = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0);
};

const INTERNAL_COMPILE = '컴파일러 오류: 내부 오류가 발생했습니다.';
const INTERNAL_EXEC = '실행기 오류: 내부 오류가 발생했습니다.';
const HOST_PATH = 'C:\\Users\\learner\\project\\node_modules\\@yowasp\\clang\\gen\\llvm.core.wasm';

let f: FakeFactory;
let runner: WasmCodeRunner;
let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  vi.useFakeTimers();
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  f = new FakeFactory();
  runner = new WasmCodeRunner(f);
});

afterEach(() => {
  // Every reply, timeout, and abort path must clear its timer.
  expect(vi.getTimerCount()).toBe(0);
  runner.dispose();
  consoleError.mockRestore();
  vi.useRealTimers();
});

describe('WasmCodeRunner', () => {
  it('compiles once and grades each test with its compare mode', async () => {
    const res = await runner.run({ code: CODE, tests: [testCase('hello', 'lenient'), testCase('hello', 'exact')] });
    expect(res.compile).toEqual({ ok: true, diagnostics: [], durationMs: expect.any(Number) });
    expect(res.results).toEqual([
      { passed: true, outcome: 'ok', stdout: 'hello \n', stderr: '', exitCode: 0, durationMs: expect.any(Number) },
      { passed: false, outcome: 'ok', stdout: 'hello \n', stderr: '', exitCode: 0, durationMs: expect.any(Number) },
    ]);
    expect(f.compileMessages()).toEqual([{ type: 'compile', id: expect.any(Number), code: CODE, opt: 'O0', language: 'c' }]);
    expect(f.execMessages().map((m) => m.wasm)).toEqual([WASM, WASM]);
  });

  it('passes optLevel to the compiler', async () => {
    await runner.run({ code: CODE, optLevel: 'O2' });
    expect(f.compileMessages()[0]?.opt).toBe('O2');
  });

  it('fails a test whose program did not finish ok, even with matching output', async () => {
    f.onExec = (msg) => executed(msg.id, { outcome: 'crash', stdout: 'hello', exitCode: null, crashReason: 'x' });
    const res = await runner.run({ code: CODE, tests: [testCase('hello')] });
    expect(res.results[0]).toMatchObject({ passed: false, outcome: 'crash', crashReason: 'x' });
  });

  it('passes on what the program never gave back, without failing the test for it', async () => {
    f.onExec = (msg) => executed(msg.id, { stdout: 'hello', leak: 'x' });
    const res = await runner.run({ code: CODE, tests: [testCase('hello')] });
    expect(res.results[0]).toMatchObject({ passed: true, outcome: 'ok', leak: 'x' });
  });

  it('runs once with req.stdin and passed null when there are no tests', async () => {
    f.onExec = (msg) => executed(msg.id, { stdout: `got ${msg.given.stdin}` });
    const withStdin = await runner.run({ code: CODE, stdin: '5' });
    expect(withStdin.results).toEqual([
      { passed: null, outcome: 'ok', stdout: 'got 5', stderr: '', exitCode: 0, durationMs: expect.any(Number) },
    ]);
    const without = await runner.run({ code: CODE });
    expect(without.results).toMatchObject([{ passed: null, stdout: 'got ' }]);
    const empty = await runner.run({ code: CODE, tests: [] });
    expect(empty.results).toEqual([]);
    expect(f.execMessages()).toHaveLength(2);
  });

  it('starts the program with the arguments and texts of the request, the code or the test', async () => {
    const code = `// === a.txt ===\nx\n// === main.c ===\n// $ ./main 1\n${CODE}\n`;
    const texts = { 'a.txt': 'x\n' };
    await runner.run({ code });
    await runner.run({ code, args: ['2'] });
    await runner.run({ code, args: [] });
    const more = { args: ['3'], files: { 'b.txt': 'y' } };
    await runner.run({ code, tests: [{ ...testCase(''), ...more }, testCase('')] });
    expect(f.execMessages().map((m) => m.given)).toEqual([
      { stdin: '', args: ['1'], files: texts },
      { stdin: '', args: ['2'], files: texts },
      { stdin: '', args: [], files: texts },
      { stdin: '', args: ['3'], files: { 'b.txt': 'y' } },
      { stdin: '', files: {} },
    ]);
  });

  it('passes a test only when the files it asks for were left as well', async () => {
    const left = [{ name: 'out.txt', size: 2, text: '1\n' }];
    f.onExec = (msg) => executed(msg.id, { stdout: 'hello', files: left });
    const asked: Record<string, string>[] = [{ 'out.txt': '1' }, { 'out.txt': '2' }, { 'none.txt': '1' }];
    const tests = asked.map((leaves) => ({ ...testCase('hello'), leaves }));
    const res = await runner.run({ code: CODE, tests });
    expect(res.results.map((r) => r.passed)).toEqual([true, false, false]);
    expect(res.results[1]?.files).toEqual(left);
  });

  it('returns compiler diagnostics without creating an executor when compilation fails', async () => {
    const diag = { line: 1, column: 5, severity: 'error', message: 'oops' } as const;
    f.onCompile = (msg) => ({
      type: 'compiled',
      id: msg.id,
      output: { ok: false, wasm: null, diagnostics: [diag], durationMs: 1 },
    });
    const res = await runner.run({ code: CODE, tests: [testCase('a')] });
    expect(res).toEqual({ compile: { ok: false, diagnostics: [diag], durationMs: expect.any(Number) }, results: [] });
    expect(f.executors).toHaveLength(0);
  });

  it('reports a compiler error reply as a failed compile and logs its detail', async () => {
    f.onCompile = (msg) => ({ type: 'error', id: msg.id, message: `clang exploded at ${HOST_PATH}` });
    const res = await runner.run({ code: CODE });
    expect(res.compile.ok).toBe(false);
    expect(res.compile.diagnostics).toEqual([{ line: 0, column: 0, severity: 'error', message: INTERNAL_COMPILE }]);
    expect(res.results).toEqual([]);
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), `clang exploded at ${HOST_PATH}`);
  });

  it('compile timeout: terminates the compiler and spawns a new one next time', async () => {
    f.onCompile = () => undefined;
    const pending = runner.run({ code: CODE, tests: [testCase('a')] });
    await vi.advanceTimersByTimeAsync(14_999);
    expect(f.compilers[0]?.terminateCalls).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    const res = await pending;
    expect(f.compilers[0]?.terminateCalls).toBe(1);
    expect(res).toEqual({
      compile: {
        ok: false,
        diagnostics: [
          { line: 0, column: 0, severity: 'error', message: '컴파일이 15초 안에 끝나지 않아 중단했습니다.' },
        ],
        durationMs: expect.any(Number),
      },
      results: [],
    });

    f.onCompile = (msg) => compiledOk(msg.id);
    const next = await runner.run({ code: CODE });
    expect(next.compile.ok).toBe(true);
    expect(f.compilers).toHaveLength(2);
  });

  it('computes the seconds in the compile timeout message from the limit', async () => {
    runner.dispose();
    runner = new WasmCodeRunner(f, { compileTimeoutMs: 3_000 });
    f.onCompile = () => undefined;
    const pending = runner.run({ code: CODE });
    await vi.advanceTimersByTimeAsync(3_000);
    expect((await pending).compile.diagnostics[0]?.message).toBe('컴파일이 3초 안에 끝나지 않아 중단했습니다.');
  });

  it('skips remaining tests after first timeout', async () => {
    f.onExec = () => undefined;
    const pending = runner.run({ code: CODE, tests: [testCase('a'), testCase('b'), testCase('c')] });
    await vi.advanceTimersByTimeAsync(1_999);
    expect(f.executors[0]?.terminateCalls).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    const res = await pending;
    expect(res.results).toEqual([
      { passed: false, ...timedOut, durationMs: expect.any(Number) },
      { passed: false, ...timedOut, durationMs: 0 },
      { passed: false, ...timedOut, durationMs: 0 },
    ]);
    expect(f.executors).toHaveLength(1);
    expect(f.executors[0]?.terminateCalls).toBe(1);
    expect(f.execMessages()).toHaveLength(1);
  });

  it('recovers after timeout', async () => {
    f.onExec = () => undefined;
    const pending = runner.run({ code: CODE });
    await vi.advanceTimersByTimeAsync(2_000);
    expect((await pending).results).toEqual([{ passed: null, ...timedOut, durationMs: expect.any(Number) }]);

    f.onExec = (msg) => executed(msg.id, { stdout: 'back' });
    const res = await runner.run({ code: CODE, tests: [testCase('back')] });
    expect(res.results).toMatchObject([{ passed: true, outcome: 'ok', stdout: 'back' }]);
    expect(f.executors).toHaveLength(2);
    expect(f.compilers).toHaveLength(1);
  });

  it('ignores a late reply from a worker that already timed out', async () => {
    f.onExec = () => undefined;
    const pending = runner.run({ code: CODE });
    await flush();
    const [late] = f.execMessages();
    await vi.advanceTimersByTimeAsync(2_000);
    expect((await pending).results[0]?.outcome).toBe('timeout');
    f.executors[0]?.emit(executed(late?.id ?? -1, { stdout: 'too late' }));

    f.onExec = (msg) => executed(msg.id, { stdout: 'fresh' });
    expect((await runner.run({ code: CODE })).results[0]?.stdout).toBe('fresh');
  });

  it('ignores an error from a worker it already replaced', async () => {
    f.onExec = () => undefined;
    const first = runner.run({ code: CODE });
    await vi.advanceTimersByTimeAsync(2_000);
    expect((await first).results[0]?.outcome).toBe('timeout');

    const second = runner.run({ code: CODE });
    await flush();
    f.executors[0]?.fail(new Error('old worker exited'));
    expect(f.executors[1]?.terminateCalls).toBe(0);
    f.executors[1]?.emit(executed(f.execMessages()[1]?.id ?? -1, { stdout: 'fine' }));
    await expect(second).resolves.toMatchObject({ results: [{ outcome: 'ok', stdout: 'fine' }] });
  });

  it('normalizes CRLF stdin', async () => {
    await runner.run({ code: CODE, stdin: '1\r\n2\r\n' });
    await runner.run({ code: CODE, tests: [testCase('x', 'lenient', 'a\r\nb\r\n')] });
    expect(f.execMessages().map((m) => m.given.stdin)).toEqual(['1\n2\n', 'a\nb\n']);
  });

  it('serializes concurrent runs', async () => {
    f.onExec = () => undefined;
    const first = runner.run({ code: 'first' });
    const second = runner.run({ code: 'second' });
    await flush();
    expect(f.compileMessages().map((m) => m.code)).toEqual(['first']);
    expect(f.execMessages()).toHaveLength(1);

    f.executors[0]?.emit(executed(f.execMessages()[0]?.id ?? -1, { stdout: 'one' }));
    await expect(first).resolves.toMatchObject({ results: [{ stdout: 'one' }] });
    await flush();
    expect(f.compileMessages().map((m) => m.code)).toEqual(['first', 'second']);

    f.executors[0]?.emit(executed(f.execMessages()[1]?.id ?? -1, { stdout: 'two' }));
    await expect(second).resolves.toMatchObject({ results: [{ stdout: 'two' }] });
  });

  it('aborting during execution terminates the executor and rejects with AbortError', async () => {
    f.onExec = () => undefined;
    const controller = new AbortController();
    const pending = runner.run({ code: CODE, tests: [testCase('a'), testCase('b')] }, { signal: controller.signal });
    await flush();
    expect(f.execMessages()).toHaveLength(1);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError', message: '실행이 취소되었습니다.' });
    expect(f.executors[0]?.terminateCalls).toBe(1);
    expect(f.execMessages()).toHaveLength(1);

    f.onExec = (msg) => executed(msg.id, { stdout: 'ok' });
    await expect(runner.run({ code: CODE })).resolves.toMatchObject({ results: [{ outcome: 'ok', stdout: 'ok' }] });
    expect(f.executors).toHaveLength(2);
  });

  it('aborting during compilation terminates the compiler', async () => {
    f.onCompile = () => undefined;
    const controller = new AbortController();
    const pending = runner.run({ code: CODE }, { signal: controller.signal });
    await flush();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(f.compilers[0]?.terminateCalls).toBe(1);
    expect(f.executors).toHaveLength(0);
  });

  it('rejects an already aborted signal without messaging any worker', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(runner.run({ code: CODE }, { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
      message: '실행이 취소되었습니다.',
    });
    expect(f.compilers).toHaveLength(0);
    expect(f.executors).toHaveLength(0);
  });

  it('removes its abort listeners when a run finishes or is aborted', async () => {
    const controller = new AbortController();
    let listeners = 0;
    const signal: AbortSignalLike = {
      get aborted() {
        return controller.signal.aborted;
      },
      addEventListener(type, listener) {
        listeners++;
        controller.signal.addEventListener(type, listener);
      },
      removeEventListener(type, listener) {
        listeners--;
        controller.signal.removeEventListener(type, listener);
      },
    };
    await runner.run({ code: CODE, tests: [testCase('a'), testCase('b')] }, { signal });
    expect(listeners).toBe(0);

    f.onExec = () => undefined;
    const pending = runner.run({ code: CODE }, { signal });
    await flush();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(listeners).toBe(0);
  });

  it('reports executor failures as crashes and continues on a fresh executor', async () => {
    let calls = 0;
    f.onExec = (msg, port) => {
      calls++;
      if (calls === 1) {
        void Promise.resolve().then(() => port.fail(new Error('worker died')));
        return undefined;
      }
      return { type: 'error', id: msg.id, message: 'bad module' };
    };
    const res = await runner.run({ code: CODE, tests: [testCase('a'), testCase('b')] });
    const crash = { outcome: 'crash', stdout: '', stderr: '', exitCode: null, passed: false };
    expect(res.results).toEqual([
      { ...crash, crashReason: INTERNAL_EXEC, durationMs: expect.any(Number) },
      { ...crash, crashReason: INTERNAL_EXEC, durationMs: expect.any(Number) },
    ]);
    expect(f.executors).toHaveLength(2);
    expect(f.executors[0]?.terminateCalls).toBe(1);
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ message: 'worker died' }));
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), 'bad module');
  });

  it('marks executor failures so callers can tell them from crashes of the program', async () => {
    f.onExec = (_msg, port) => {
      void Promise.resolve().then(() => port.fail(new Error('worker died')));
      return undefined;
    };
    const broken = await runner.run({ code: CODE });
    f.onExec = (msg) => ({ type: 'error', id: msg.id, message: 'bad module' });
    const refused = await runner.run({ code: CODE });
    f.onExec = (msg) => executed(msg.id, { outcome: 'crash', exitCode: null, crashReason: '0으로 나누었습니다' });
    const crashed = await runner.run({ code: CODE });
    f.onExec = (msg) => executed(msg.id, { stdout: 'ok' });
    const fine = await runner.run({ code: CODE });

    expect(isExecutorFailure(broken.results[0]!)).toBe(true);
    expect(isExecutorFailure(refused.results[0]!)).toBe(true);
    expect(isExecutorFailure(crashed.results[0]!)).toBe(false);
    expect(isExecutorFailure(fine.results[0]!)).toBe(false);
  });

  // The web reloads a lost compiler on these (CompilerProvider), so the mark must follow the wording here.
  it('marks compiler failures so callers can tell them from errors in the code', async () => {
    f.onCompile = (msg) => ({ type: 'error', id: msg.id, message: 'clang exploded' });
    const refused = await runner.run({ code: CODE });
    f.onCompile = (msg) => ({ type: 'version', id: msg.id, version: 'clang x' });
    const garbled = await runner.run({ code: CODE });
    f.onCompile = (_msg, port) => {
      void Promise.resolve().then(() => port.fail(new Error('worker died')));
      return undefined;
    };
    const broken = await runner.run({ code: CODE });
    f.onCompile = () => undefined;
    const pending = runner.run({ code: CODE });
    await vi.advanceTimersByTimeAsync(15_000);
    const timedOut = await pending;

    const failedWith = (line: number, message: string) => {
      f.onCompile = (msg) => ({
        type: 'compiled',
        id: msg.id,
        output: { ok: false, wasm: null, diagnostics: [{ line, column: 1, severity: 'error', message }], durationMs: 1 },
      });
      return runner.run({ code: CODE });
    };
    const badCode = await failedWith(3, "expected ';' after expression");
    const unlinked = await failedWith(0, 'undefined symbol: main');
    f.onCompile = (msg) => compiledOk(msg.id);
    const fine = await runner.run({ code: CODE });

    for (const resp of [refused, garbled, broken, timedOut]) expect(isCompilerFailure(resp)).toBe(true);
    for (const resp of [badCode, unlinked, fine]) expect(isCompilerFailure(resp)).toBe(false);
  });

  it('rejects an invalid request without starting a worker', async () => {
    await expect(runner.run({ code: '' })).rejects.toMatchObject({ name: 'ZodError' });
    expect(f.compilers).toHaveLength(0);
    await expect(runner.run({ code: CODE })).resolves.toMatchObject({ compile: { ok: true } });
  });

  it('health() reports the compiler version', async () => {
    await expect(runner.health()).resolves.toEqual({ ok: true, compiler: 'clang test' });
  });

  it('health() reports not ok when the compiler does not answer in time', async () => {
    f.onVersion = () => undefined;
    const pending = runner.health();
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(pending).resolves.toEqual({ ok: false, compiler: null });
  });

  it('health() reports not ok when the compiler worker fails', async () => {
    f.onVersion = (_msg, port) => {
      void Promise.resolve().then(() => port.fail(new Error('load failed')));
      return undefined;
    };
    await expect(runner.health()).resolves.toEqual({ ok: false, compiler: null });
  });

  it('warmup() compiles a trivial program once', async () => {
    await runner.warmup();
    expect(f.compileMessages()).toEqual([
      { type: 'compile', id: expect.any(Number), code: 'int main(void){return 0;}', opt: 'O0', language: 'c' },
    ]);
    expect(f.executors).toHaveLength(0);
  });

  it('dispose() terminates every worker it created', async () => {
    await runner.run({ code: CODE });
    runner.dispose();
    expect(f.compilers[0]?.terminateCalls).toBe(1);
    expect(f.executors[0]?.terminateCalls).toBe(1);
  });

  it('logs nothing on a normal run', async () => {
    await runner.run({ code: CODE, tests: [testCase('hello')] });
    await runner.health();
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe('worker replies are checked before use', () => {
  const okResult = { outcome: 'ok', stdout: 'hello', stderr: '', exitCode: 0, durationMs: 1 };

  it.each([
    ['a BigInt exit code', { exitCode: 10n }],
    ['a fractional exit code', { exitCode: 1.5 }],
    ['a NaN exit code', { exitCode: Number.NaN }],
    ['an unknown outcome', { outcome: 'pwned' }],
    ['a non-string stdout', { stdout: 42 }],
    ['a negative duration', { durationMs: -1 }],
    ['stdout past the output limit', { stdout: 'x'.repeat(65_537) }],
  ])('maps an executor reply with %s to an executor error', async (_name, patch) => {
    f.onExec = (msg) => ({ type: 'executed', id: msg.id, result: { ...okResult, ...patch } }) as unknown as FromExecutor;
    const res = await runner.run({ code: CODE, tests: [testCase('hello')] });
    expect(res.results).toEqual([
      {
        passed: false,
        outcome: 'crash',
        stdout: '',
        stderr: '',
        exitCode: null,
        crashReason: INTERNAL_EXEC,
        durationMs: expect.any(Number),
      },
    ]);
    expect(runResponseSchema.safeParse(res).success).toBe(true);
    expect(consoleError).toHaveBeenCalled();
  });

  it.each([
    ['no result', (id: number) => ({ type: 'executed', id })],
    ['the wrong reply type', (id: number) => ({ type: 'compiled', id, output: { ok: true } })],
  ])('maps an executor reply with %s to an executor error', async (_name, reply) => {
    f.onExec = (msg) => reply(msg.id) as unknown as FromExecutor;
    const res = await runner.run({ code: CODE });
    expect(res.results).toMatchObject([{ passed: null, outcome: 'crash', crashReason: INTERNAL_EXEC }]);
  });

  it('drops unknown keys from an executor reply', async () => {
    f.onExec = (msg) => ({ type: 'executed', id: msg.id, result: { ...okResult, extra: 'x' } }) as unknown as FromExecutor;
    const res = await runner.run({ code: CODE });
    expect(res.results).toEqual([
      { passed: null, outcome: 'ok', stdout: 'hello', stderr: '', exitCode: 0, durationMs: expect.any(Number) },
    ]);
  });

  it.each([
    ['ok but no wasm', { ok: true, wasm: null }],
    ['wasm that is not bytes', { ok: true, wasm: [0, 0x61, 0x73, 0x6d] }],
    ['diagnostics that are not a list', { diagnostics: 'oops' }],
    ['a diagnostic with an unknown severity', { diagnostics: [{ line: 1, column: 1, severity: 'fatal', message: 'x' }] }],
    ['a missing ok flag', { ok: undefined }],
    ['more than 100 diagnostics', { diagnostics: Array(101).fill({ line: 1, column: 1, severity: 'warning', message: 'x' }) }],
    ['a diagnostic message past 500 characters', { diagnostics: [{ line: 1, column: 1, severity: 'warning', message: 'x'.repeat(501) }] }],
  ])('maps a compiler reply with %s to a compiler error', async (_name, patch) => {
    f.onCompile = (msg) =>
      ({
        type: 'compiled',
        id: msg.id,
        output: { ok: true, wasm: WASM, diagnostics: [], durationMs: 1, ...patch },
      }) as unknown as FromCompiler;
    const res = await runner.run({ code: CODE, tests: [testCase('a')] });
    expect(res).toEqual({
      compile: {
        ok: false,
        diagnostics: [{ line: 0, column: 0, severity: 'error', message: INTERNAL_COMPILE }],
        durationMs: expect.any(Number),
      },
      results: [],
    });
    expect(f.executors).toHaveLength(0);
    expect(consoleError).toHaveBeenCalled();
  });

  it('maps a compiler reply of the wrong type to a compiler error', async () => {
    f.onCompile = (msg) => ({ type: 'version', id: msg.id, version: 'clang x' });
    const res = await runner.run({ code: CODE });
    expect(res.compile.diagnostics).toEqual([{ line: 0, column: 0, severity: 'error', message: INTERNAL_COMPILE }]);
  });

  it('ignores wasm sent with a failed compile', async () => {
    f.onCompile = (msg) => ({
      type: 'compiled',
      id: msg.id,
      output: { ok: false, wasm: WASM, diagnostics: [{ line: 1, column: 1, severity: 'error', message: 'x' }], durationMs: 1 },
    });
    const res = await runner.run({ code: CODE });
    expect(res.compile.ok).toBe(false);
    expect(f.executors).toHaveLength(0);
  });

  it('health() reports not ok for an error reply or a malformed version', async () => {
    f.onVersion = (msg) => ({ type: 'error', id: msg.id, message: `ENOENT ${HOST_PATH}` });
    await expect(runner.health()).resolves.toEqual({ ok: false, compiler: null });
    f.onVersion = (msg) => ({ type: 'version', id: msg.id, version: 42 }) as unknown as FromCompiler;
    await expect(runner.health()).resolves.toEqual({ ok: false, compiler: null });
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), `ENOENT ${HOST_PATH}`);
  });
});

describe('environment failures stay out of learner-visible text', () => {
  it('a worker error event', async () => {
    f.onExec = (_msg, port) => {
      void Promise.resolve().then(() => port.fail(new Error(`Cannot find module ${HOST_PATH}`)));
      return undefined;
    };
    const res = await runner.run({ code: CODE });
    expect(res.results[0]?.crashReason).toBe(INTERNAL_EXEC);
    expect(JSON.stringify(res)).not.toContain('Users');
    expect(consoleError).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ message: `Cannot find module ${HOST_PATH}` }),
    );
  });

  it('a worker that cannot be created', async () => {
    runner.dispose();
    runner = new WasmCodeRunner({
      compiler: () => {
        throw new Error(`Cannot find module ${HOST_PATH}`);
      },
      executor: () => f.executor(),
    });
    const res = await runner.run({ code: CODE });
    expect(res.compile.diagnostics).toEqual([{ line: 0, column: 0, severity: 'error', message: INTERNAL_COMPILE }]);
    expect(JSON.stringify(res)).not.toContain('Users');
    expect(consoleError).toHaveBeenCalled();
  });

  it('a request that cannot be posted', async () => {
    f.onExec = () => {
      throw new Error(`DataCloneError at ${HOST_PATH}`);
    };
    const res = await runner.run({ code: CODE });
    expect(res.results[0]?.crashReason).toBe(INTERNAL_EXEC);
    expect(JSON.stringify(res)).not.toContain('Users');
  });

  it('rejects run after dispose', async () => {
    runner.dispose();
    await expect(runner.run({ code: CODE })).rejects.toThrow('실행기가 종료되었습니다.');
    expect(f.compilers).toHaveLength(0);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('rejects queued and running runs on dispose', async () => {
    f.onCompile = () => undefined;
    const a = runner.run({ code: CODE });
    const b = runner.run({ code: CODE });
    const settled = Promise.allSettled([a, b]);
    await flush();
    runner.dispose();
    const [ra, rb] = await settled;
    for (const r of [ra, rb]) {
      expect(r?.status).toBe('rejected');
      expect((r as PromiseRejectedResult).reason).toEqual(new Error('실행기가 종료되었습니다.'));
    }
  });

  it('aborts a queued run immediately', async () => {
    let hold: ((msg: CompileMsg) => void) | undefined;
    f.onCompile = (_msg, port) => {
      hold = (m) => port.emit(compiledOk(m.id));
      return undefined;
    };
    const a = runner.run({ code: CODE });
    await flush();
    const ctl = new AbortController();
    const b = runner.run({ code: CODE }, { signal: ctl.signal });
    const bResult = b.then(
      () => undefined,
      (err: unknown) => err as Error,
    );
    await flush();
    ctl.abort();
    const err = await bResult;
    expect(err?.name).toBe('AbortError');
    const first = f.compileMessages()[0];
    expect(first).toBeDefined();
    hold?.(first as CompileMsg);
    await a;
    await flush();
    expect(f.compileMessages()).toHaveLength(1);
  });

  it('health waits healthTimeoutMs', async () => {
    runner.dispose();
    runner = new WasmCodeRunner(f, {
      compileTimeoutMs: 15_000,
      healthTimeoutMs: 60_000,
    });
    f.onVersion = () => undefined;
    let result: unknown;
    const pending = runner.health().then((h) => (result = h));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(45_000);
    await pending;
    expect(result).toEqual({ ok: false, compiler: null });
    expect(f.compilers[0]?.terminateCalls).toBe(0);
  });

  describe('while the compiler downloads', () => {
    const progress = (done: number, total = 1000): FromCompiler => ({ type: 'progress', done, total });
    beforeEach(() => {
      runner.dispose();
      runner = new WasmCodeRunner(f, { compileTimeoutMs: 15_000, healthTimeoutMs: 60_000 });
      f.onVersion = () => undefined;
    });

    it('health passes on how far it is', async () => {
      const heard: number[] = [];
      const pending = runner.health({ onProgress: (fraction) => heard.push(fraction) });
      f.compilers[0]?.emit(progress(250));
      f.compilers[0]?.emit(progress(1000));
      f.compilers[0]?.emit({ type: 'version', id: (f.compilers[0].sent[0] as VersionMsg).id, version: 'clang test' });
      await expect(pending).resolves.toEqual({ ok: true, compiler: 'clang test' });
      // Answered: it hears no more.
      f.compilers[0]?.emit(progress(1000));
      expect(heard).toEqual([0.25, 1]);
    });

    it('its wait starts over each time something arrives', async () => {
      let result: unknown;
      const pending = runner.health().then((h) => (result = h));
      for (const done of [100, 200, 300]) {
        await vi.advanceTimersByTimeAsync(59_000);
        f.compilers[0]?.emit(progress(done));
      }
      await vi.advanceTimersByTimeAsync(59_999);
      expect(result).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      await pending;
      expect(result).toEqual({ ok: false, compiler: null });
    });

    it('a compile that waits for the same download is not stopped by it', async () => {
      f.onCompile = () => undefined;
      const pending = runner.run({ code: CODE });
      await flush();
      await vi.advanceTimersByTimeAsync(14_000);
      f.compilers[0]?.emit(progress(500));
      await vi.advanceTimersByTimeAsync(14_000);
      expect(f.compilers[0]?.terminateCalls).toBe(0);
      f.compilers[0]?.emit(compiledOk(f.compileMessages()[0]?.id ?? -1));
      await expect(pending).resolves.toMatchObject({ compile: { ok: true } });
    });

    it('nor one that waits for a file of its own, of which nobody is told', async () => {
      f.onCompile = () => undefined;
      const heard: number[] = [];
      const health = runner.health({ onProgress: (fraction) => heard.push(fraction) });
      const pending = runner.run({ code: CODE, language: 'cpp' });
      await flush();
      for (let i = 0; i < 3; i++) {
        await vi.advanceTimersByTimeAsync(14_000);
        f.compilers[0]?.emit({ type: 'alive' });
      }
      expect(f.compilers[0]?.terminateCalls).toBe(0);
      expect(f.compileMessages()[0]?.language).toBe('cpp');
      f.compilers[0]?.emit(compiledOk(f.compileMessages()[0]?.id ?? -1));
      await expect(pending).resolves.toMatchObject({ compile: { ok: true } });
      expect(heard).toEqual([]);
      runner.dispose();
      await health;
    });

    it.each([
      ['no numbers', { type: 'progress', done: '1', total: 2 }],
      ['not a number', { type: 'progress', done: Number.NaN, total: 2 }],
      ['nothing to download', { type: 'progress', done: 0, total: 0 }],
      ['more than there is', { type: 'progress', done: 3, total: 2 }],
      ['less than nothing', { type: 'progress', done: -1, total: 2 }],
    ])('leaves out a progress that says %s', async (_what, msg) => {
      const heard: number[] = [];
      const pending = runner.health({ onProgress: (fraction) => heard.push(fraction) });
      await vi.advanceTimersByTimeAsync(59_000);
      f.compilers[0]?.emit(msg);
      await vi.advanceTimersByTimeAsync(1_000);
      await expect(pending).resolves.toEqual({ ok: false, compiler: null });
      expect(heard).toEqual([]);
    });
  });

  it('run deadline skips the remaining tests', async () => {
    runner.dispose();
    runner = new WasmCodeRunner(f, { runDeadlineMs: 3_000 });
    f.onExec = (msg, port) => {
      setTimeout(() => port.emit(executed(msg.id, { stdout: 'x' })), 1_500);
      return undefined;
    };
    const pending = runner.run({
      code: CODE,
      tests: [testCase('x'), testCase('x'), testCase('x'), testCase('x')],
    });
    await vi.advanceTimersByTimeAsync(3_000);
    const res = await pending;
    expect(res.results).toHaveLength(4);
    expect(res.results[2]).toEqual({
      passed: false,
      ...timedOut,
      durationMs: 0,
    });
    expect(res.results[3]).toEqual({
      passed: false,
      ...timedOut,
      durationMs: 0,
    });
    expect(f.execMessages()).toHaveLength(2);
    expect(f.executors[0]?.terminateCalls).toBe(0);
  });
});
