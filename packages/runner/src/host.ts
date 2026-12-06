import { compareOutput, runRequestSchema } from '@clg/core';
import type {
  AbortSignalLike,
  CodeRunner,
  OptLevel,
  RunOptions,
  RunRequest,
  RunResponse,
  RunnerHealth,
  TestRunResult,
} from '@clg/core';
import { LIMITS } from './limits.ts';
import type { FromCompiler, FromExecutor, ToCompiler, ToExecutor, WorkerFactory, WorkerPort } from './protocol.ts';

// Overridable timeouts, typed as plain numbers: `typeof LIMITS` is `as const`, so its literal
// types would accept only the default values.
export type RunnerLimits = { [K in 'compileTimeoutMs' | 'execTimeoutMs']?: number };

const WARMUP_CODE = 'int main(void){return 0;}';
const ABORT_MESSAGE = '실행이 취소되었습니다.';
const DISPOSED_MESSAGE = '실행기가 종료되었습니다.';
const EXEC_TIMEOUT_MESSAGE = '실행 시간 제한을 넘었습니다.';
const TIMED_OUT = { outcome: 'timeout', stdout: '', stderr: '', exitCode: null } as const;

type Outcome<Res> = { kind: 'reply'; msg: Res } | { kind: 'timeout' } | { kind: 'failed'; message: string };
type CompileResult = { compile: RunResponse['compile']; wasm: Uint8Array | null };
type ExecOutcome = Omit<TestRunResult, 'passed'>;

function abortError(): Error {
  const err = new Error(ABORT_MESSAGE);
  err.name = 'AbortError';
  return err;
}

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// A lazily spawned worker and the requests waiting on it. Every request settles exactly once:
// on its reply, its timeout, an abort (which kills the worker), or the worker being killed.
class WorkerSlot<Req extends { id: number }, Res> {
  readonly #spawn: () => WorkerPort;
  readonly #pending = new Map<number, (outcome: Outcome<Res>) => void>();
  #port: WorkerPort | null = null;
  #closed = false;

  constructor(spawn: () => WorkerPort) {
    this.#spawn = spawn;
  }

  // Resolves with the reply, 'timeout' (the caller decides whether to kill), or 'failed'.
  // Rejects only with AbortError, after terminating this worker.
  request(msg: Req, timeoutMs: number, signal?: AbortSignalLike): Promise<Outcome<Res>> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }
      let port: WorkerPort;
      try {
        port = this.#ensurePort();
      } catch (err) {
        resolve({ kind: 'failed', message: messageOf(err) });
        return;
      }
      const cleanup = (): void => {
        clearTimeout(timer);
        this.#pending.delete(msg.id);
        signal?.removeEventListener('abort', onAbort);
      };
      const finish = (outcome: Outcome<Res>): void => {
        cleanup();
        resolve(outcome);
      };
      const onAbort = (): void => {
        cleanup();
        this.kill(ABORT_MESSAGE);
        reject(abortError());
      };
      const timer = setTimeout(() => finish({ kind: 'timeout' }), timeoutMs);
      this.#pending.set(msg.id, finish);
      signal?.addEventListener('abort', onAbort);
      try {
        port.postMessage(msg);
      } catch (err) {
        finish({ kind: 'failed', message: messageOf(err) });
      }
    });
  }

  // Terminates the worker (the next request spawns a new one) and fails everything still waiting on it.
  kill(reason: string): void {
    const port = this.#port;
    this.#port = null;
    port?.terminate();
    for (const finish of [...this.#pending.values()]) finish({ kind: 'failed', message: reason });
  }

  close(): void {
    this.#closed = true;
    this.kill(DISPOSED_MESSAGE);
  }

  #ensurePort(): WorkerPort {
    if (this.#closed) throw new Error(DISPOSED_MESSAGE);
    if (this.#port !== null) return this.#port;
    const port = this.#spawn();
    this.#port = port;
    // Ignore events from a port that was already killed: its late error must not kill its replacement,
    // and (ids being unique) its late replies have no waiter left anyway.
    port.onMessage((raw) => {
      const id = (raw as { id?: unknown } | null)?.id;
      if (this.#port !== port || typeof id !== 'number') return;
      this.#pending.get(id)?.({ kind: 'reply', msg: raw as Res });
    });
    port.onError((err) => {
      if (this.#port === port) this.kill(err.message);
    });
    return port;
  }
}

function failedCompile(message: string, durationMs: number): CompileResult {
  return {
    compile: { ok: false, diagnostics: [{ line: 0, column: 0, severity: 'error', message }], durationMs },
    wasm: null,
  };
}

function executorCrash(message: string, durationMs: number): ExecOutcome {
  return {
    outcome: 'crash',
    stdout: '',
    stderr: '',
    exitCode: null,
    crashReason: `실행기 오류: ${message}`,
    durationMs,
  };
}

// Implements CodeRunner on two workers: a reused compiler and an executor that is terminated
// (and respawned on demand) whenever a user program overruns its time limit or a run is aborted.
export class WasmCodeRunner implements CodeRunner {
  readonly #compiler: WorkerSlot<ToCompiler, FromCompiler>;
  readonly #executor: WorkerSlot<ToExecutor, FromExecutor>;
  readonly #compileTimeoutMs: number;
  readonly #execTimeoutMs: number;
  #nextId = 1;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(factory: WorkerFactory, limits: RunnerLimits = {}) {
    this.#compiler = new WorkerSlot(() => factory.compiler());
    this.#executor = new WorkerSlot(() => factory.executor());
    this.#compileTimeoutMs = limits.compileTimeoutMs ?? LIMITS.compileTimeoutMs;
    this.#execTimeoutMs = limits.execTimeoutMs ?? LIMITS.execTimeoutMs;
  }

  async run(req: RunRequest, opts: RunOptions = {}): Promise<RunResponse> {
    const { signal } = opts;
    if (signal?.aborted) throw abortError();
    const parsed = runRequestSchema.parse(req);
    return this.#enqueue(() => this.#runNow(parsed, signal));
  }

  // Not queued, so it answers even while a run is busy. Waits at most compileTimeoutMs and never
  // kills the compiler, since a run may be using it.
  async health(): Promise<RunnerHealth> {
    const outcome = await this.#compiler.request({ type: 'version', id: this.#id() }, this.#compileTimeoutMs);
    if (outcome.kind !== 'reply' || outcome.msg.type !== 'version') return { ok: false, compiler: null };
    return { ok: true, compiler: outcome.msg.version };
  }

  // Loads the compiler ahead of the first run. Failures are left for run() and health() to report.
  async warmup(): Promise<void> {
    await this.#enqueue(() => this.#compile(WARMUP_CODE, 'O0'));
  }

  dispose(): void {
    this.#compiler.close();
    this.#executor.close();
  }

  #id(): number {
    return this.#nextId++;
  }

  // One task at a time; a rejected task does not block the ones behind it.
  #enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.#queue.then(task);
    this.#queue = result.catch(() => undefined);
    return result;
  }

  async #runNow(req: RunRequest, signal?: AbortSignalLike): Promise<RunResponse> {
    const { compile, wasm } = await this.#compile(req.code, req.optLevel ?? 'O0', signal);
    if (wasm === null) return { compile, results: [] };
    if (req.tests === undefined) {
      return { compile, results: [{ passed: null, ...(await this.#exec(wasm, req.stdin ?? '', signal)) }] };
    }
    const results: TestRunResult[] = [];
    let timedOut = false;
    for (const test of req.tests) {
      // After one timeout the rest would most likely time out too; skip them instead of waiting.
      if (timedOut) {
        results.push({ passed: false, ...TIMED_OUT, durationMs: 0 });
        continue;
      }
      const result = await this.#exec(wasm, test.stdin, signal);
      timedOut = result.outcome === 'timeout';
      const passed = result.outcome === 'ok' && compareOutput(result.stdout, test.expected, test.mode);
      results.push({ passed, ...result });
    }
    return { compile, results };
  }

  async #compile(code: string, opt: OptLevel, signal?: AbortSignalLike): Promise<CompileResult> {
    const started = performance.now();
    const outcome = await this.#compiler.request(
      { type: 'compile', id: this.#id(), code, opt },
      this.#compileTimeoutMs,
      signal,
    );
    const durationMs = performance.now() - started;
    if (outcome.kind === 'timeout') {
      const message = `컴파일이 ${this.#compileTimeoutMs / 1000}초 안에 끝나지 않아 중단했습니다.`;
      this.#compiler.kill(message);
      return failedCompile(message, durationMs);
    }
    if (outcome.kind === 'failed') return failedCompile(`컴파일러 오류: ${outcome.message}`, durationMs);
    const reply = outcome.msg;
    if (reply.type !== 'compiled') {
      const detail = reply.type === 'error' ? reply.message : '알 수 없는 응답입니다.';
      return failedCompile(`컴파일러 오류: ${detail}`, durationMs);
    }
    const { ok, wasm, diagnostics } = reply.output;
    return { compile: { ok, diagnostics, durationMs }, wasm: ok ? wasm : null };
  }

  async #exec(wasm: Uint8Array, stdin: string, signal?: AbortSignalLike): Promise<ExecOutcome> {
    const started = performance.now();
    const outcome = await this.#executor.request(
      { type: 'exec', id: this.#id(), wasm, stdin: stdin.replaceAll('\r\n', '\n') },
      this.#execTimeoutMs,
      signal,
    );
    const durationMs = performance.now() - started;
    if (outcome.kind === 'timeout') {
      this.#executor.kill(EXEC_TIMEOUT_MESSAGE);
      return { ...TIMED_OUT, durationMs };
    }
    if (outcome.kind === 'failed') return executorCrash(outcome.message, durationMs);
    const reply = outcome.msg;
    if (reply.type === 'error') return executorCrash(reply.message, durationMs);
    const { outcome: kind, stdout, stderr, exitCode, crashReason } = reply.result;
    const result: ExecOutcome = { outcome: kind, stdout, stderr, exitCode, durationMs };
    if (crashReason !== undefined) result.crashReason = crashReason;
    return result;
  }
}
