import { argsOf, compareOutput, dataFiles, runRequestSchema, runResponseSchema, testRunResultSchema, wrongFiles } from '@clg/core';
import type {
  AbortSignalLike,
  CodeRunner,
  HealthOptions,
  Language,
  OptLevel,
  RunOptions,
  RunRequest,
  RunResponse,
  RunnerHealth,
  TestRunResult,
} from '@clg/core';
import { LIMITS } from './limits.ts';
import type { Given, ToCompiler, ToExecutor, WorkerFactory, WorkerPort } from './protocol.ts';

// Overridable timeouts, typed as plain numbers: `typeof LIMITS` is `as const`, so its literal
// types would accept only the default values.
export type RunnerLimits = {
  [K in 'compileTimeoutMs' | 'execTimeoutMs' | 'healthTimeoutMs' | 'runDeadlineMs']?: number;
};

const WARMUP_CODE = 'int main(void){return 0;}';
const ABORT_MESSAGE = '실행이 취소되었습니다.';
const DISPOSED_MESSAGE = '실행기가 종료되었습니다.';
const EXEC_TIMEOUT_MESSAGE = '실행 시간 제한을 넘었습니다.';
// Shown instead of the details of an environment failure, which can hold host paths.
const INTERNAL_ERROR_MESSAGE = '내부 오류가 발생했습니다.';
// Starts the crashReason of a run the executor itself failed (see executorCrash).
const EXECUTOR_ERROR_PREFIX = '실행기 오류: ';
// Start the line-0 message of a compile the compiler itself failed (see failedCompile): it was stopped
// at its time limit, or its worker failed. clang's own messages are English, so neither can clash.
const COMPILE_TIMEOUT_PREFIX = '컴파일이 ';
const COMPILER_ERROR_PREFIX = '컴파일러 오류: ';
const TIMED_OUT = { outcome: 'timeout', stdout: '', stderr: '', exitCode: null } as const;

// A reply is `unknown` until checked: it crossed a thread boundary.
type Outcome = { kind: 'reply'; msg: unknown } | { kind: 'timeout' } | { kind: 'failed'; message: string };
type CompileResult = { compile: RunResponse['compile']; wasm: Uint8Array | null };
type ExecOutcome = Omit<TestRunResult, 'passed'>;
type Checked<T> = { ok: true; value: T } | { ok: false; detail: unknown };

const execResultSchema = testRunResultSchema.omit({ passed: true });
const compileOutputSchema = runResponseSchema.shape.compile;

function disposedError(): Error {
  return new Error(DISPOSED_MESSAGE);
}

function abortError(): Error {
  const err = new Error(ABORT_MESSAGE);
  err.name = 'AbortError';
  return err;
}

// Environment failures go to the console in full; learners see INTERNAL_ERROR_MESSAGE.
function logInternal(worker: string, detail: unknown): void {
  console.error(`[@clg/runner] ${worker} worker failure:`, detail);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Not the expected reply: an `error` reply carries the worker's own description of the failure.
function unexpected(msg: unknown): { ok: false; detail: unknown } {
  return { ok: false, detail: isRecord(msg) && msg.type === 'error' ? msg.message : msg };
}

function checkCompiled(msg: unknown): Checked<CompileResult> {
  if (!isRecord(msg) || msg.type !== 'compiled' || !isRecord(msg.output)) return unexpected(msg);
  const output = compileOutputSchema.safeParse(msg.output);
  if (!output.success) return { ok: false, detail: output.error };
  const { ok, diagnostics } = output.data;
  let wasm: Uint8Array | null = null;
  if (ok) {
    if (!(msg.output.wasm instanceof Uint8Array)) return { ok: false, detail: 'successful compile without wasm' };
    wasm = msg.output.wasm;
  }
  // The caller measures the duration itself.
  return { ok: true, value: { compile: { ok, diagnostics, durationMs: 0 }, wasm } };
}

function checkExecuted(msg: unknown): Checked<ExecOutcome> {
  if (!isRecord(msg) || msg.type !== 'executed') return unexpected(msg);
  const result = execResultSchema.safeParse(msg.result);
  return result.success ? { ok: true, value: result.data } : { ok: false, detail: result.error };
}

// How much of its download a compiler worker says it has, from 0 to 1, or null for any other message.
function progressOf(msg: unknown): number | null {
  if (!isRecord(msg) || msg.type !== 'progress') return null;
  const { done, total } = msg;
  if (typeof done !== 'number' || typeof total !== 'number') return null;
  const fraction = done / total;
  return fraction >= 0 && fraction <= 1 ? fraction : null;
}

interface Waiter {
  finish(outcome: Outcome): void;
  /** The worker is still downloading what the request needs; `fraction`, how much of the compiler there is. */
  progress(fraction?: number): void;
}

// A lazily spawned worker and the requests waiting on it. Every request settles exactly once:
// on its reply, its timeout, an abort (which kills the worker), or the worker being killed.
// A `failed` outcome's message is always fixed text, safe to show to learners.
class WorkerSlot<Req extends { id: number }> {
  readonly #name: string;
  readonly #spawn: () => WorkerPort;
  readonly #pending = new Map<number, Waiter>();
  #port: WorkerPort | null = null;
  #closed = false;

  constructor(name: string, spawn: () => WorkerPort) {
    this.#name = name;
    this.#spawn = spawn;
  }

  // Resolves with the reply, 'timeout' (the caller decides whether to kill), or 'failed'.
  // Rejects only with AbortError, after terminating this worker.
  // A download says nothing of how slow the worker is, so the time limit starts over as long as one goes on.
  request(
    msg: Req,
    timeoutMs: number,
    signal?: AbortSignalLike,
    onProgress?: (fraction: number) => void,
  ): Promise<Outcome> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }
      if (this.#closed) {
        resolve({ kind: 'failed', message: DISPOSED_MESSAGE });
        return;
      }
      let port: WorkerPort;
      try {
        port = this.#ensurePort();
      } catch (err) {
        logInternal(this.#name, err);
        resolve({ kind: 'failed', message: INTERNAL_ERROR_MESSAGE });
        return;
      }
      const cleanup = (): void => {
        clearTimeout(timer);
        this.#pending.delete(msg.id);
        signal?.removeEventListener('abort', onAbort);
      };
      const finish = (outcome: Outcome): void => {
        cleanup();
        resolve(outcome);
      };
      const onAbort = (): void => {
        cleanup();
        this.kill(ABORT_MESSAGE);
        reject(abortError());
      };
      const limit = (): ReturnType<typeof setTimeout> => setTimeout(() => finish({ kind: 'timeout' }), timeoutMs);
      let timer = limit();
      const progress = (fraction?: number): void => {
        clearTimeout(timer);
        timer = limit();
        if (fraction !== undefined) onProgress?.(fraction);
      };
      this.#pending.set(msg.id, { finish, progress });
      signal?.addEventListener('abort', onAbort);
      try {
        port.postMessage(msg);
      } catch (err) {
        logInternal(this.#name, err);
        finish({ kind: 'failed', message: INTERNAL_ERROR_MESSAGE });
      }
    });
  }

  // Terminates the worker (the next request spawns a new one) and fails everything still waiting on it.
  kill(reason: string): void {
    const port = this.#port;
    this.#port = null;
    port?.terminate();
    for (const { finish } of [...this.#pending.values()]) finish({ kind: 'failed', message: reason });
  }

  close(): void {
    this.#closed = true;
    this.kill(DISPOSED_MESSAGE);
  }

  #ensurePort(): WorkerPort {
    if (this.#port !== null) return this.#port;
    const port = this.#spawn();
    this.#port = port;
    // Ignore events from a port that was already killed: its late error must not kill its replacement,
    // and (ids being unique) its late replies have no waiter left anyway.
    port.onMessage((raw) => {
      if (this.#port !== port) return;
      const fraction = progressOf(raw);
      if (fraction !== null || (isRecord(raw) && raw.type === 'alive')) {
        for (const { progress } of [...this.#pending.values()]) progress(fraction ?? undefined);
        return;
      }
      const id = isRecord(raw) ? raw.id : undefined;
      if (typeof id === 'number') this.#pending.get(id)?.finish({ kind: 'reply', msg: raw });
    });
    port.onError((err) => {
      if (this.#port !== port) return;
      logInternal(this.#name, err);
      this.kill(INTERNAL_ERROR_MESSAGE);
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
    crashReason: `${EXECUTOR_ERROR_PREFIX}${message}`,
    durationMs,
  };
}

/**
 * True when a result reports a failure of the executor itself (a worker that could not start, died,
 * sent a bad reply, or was disposed) rather than of the program it ran. Such a result says nothing
 * about the program, so callers must not store it as the program's outcome.
 */
export function isExecutorFailure(result: Pick<TestRunResult, 'outcome' | 'crashReason'>): boolean {
  return result.outcome === 'crash' && result.crashReason?.startsWith(EXECUTOR_ERROR_PREFIX) === true;
}

/**
 * True when a compile failed because of the compiler itself (stopped at its time limit, or its worker
 * failed, died, sent a bad reply or was disposed) rather than because of the code. The compiler worker
 * is gone after such a failure and the next compile loads it again from scratch.
 */
export function isCompilerFailure(resp: Pick<RunResponse, 'compile'>): boolean {
  return (
    !resp.compile.ok &&
    resp.compile.diagnostics.some(
      (d) =>
        d.line === 0 && (d.message.startsWith(COMPILE_TIMEOUT_PREFIX) || d.message.startsWith(COMPILER_ERROR_PREFIX)),
    )
  );
}

// Implements CodeRunner on two workers: a reused compiler and an executor that is terminated
// (and respawned on demand) whenever a user program overruns its time limit or a run is aborted.
export class WasmCodeRunner implements CodeRunner {
  readonly #compiler: WorkerSlot<ToCompiler>;
  readonly #executor: WorkerSlot<ToExecutor>;
  readonly #compileTimeoutMs: number;
  readonly #execTimeoutMs: number;
  readonly #healthTimeoutMs: number;
  readonly #runDeadlineMs: number;
  #disposed = false;
  #nextId = 1;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(factory: WorkerFactory, limits: RunnerLimits = {}) {
    this.#compiler = new WorkerSlot('compiler', () => factory.compiler());
    this.#executor = new WorkerSlot('executor', () => factory.executor());
    this.#compileTimeoutMs = limits.compileTimeoutMs ?? LIMITS.compileTimeoutMs;
    this.#execTimeoutMs = limits.execTimeoutMs ?? LIMITS.execTimeoutMs;
    this.#healthTimeoutMs = limits.healthTimeoutMs ?? this.#compileTimeoutMs;
    this.#runDeadlineMs = limits.runDeadlineMs ?? Infinity;
  }

  async run(req: RunRequest, opts: RunOptions = {}): Promise<RunResponse> {
    const { signal } = opts;
    if (this.#disposed) throw disposedError();
    if (signal?.aborted) throw abortError();
    const parsed = runRequestSchema.parse(req);
    let started = false;
    const work = this.#enqueue(() => {
      if (this.#disposed) throw disposedError();
      if (signal?.aborted) throw abortError();
      started = true;
      return this.#runNow(parsed, signal);
    });
    if (signal === undefined) return work;
    // While queued, an abort rejects at once; once started, the worker slot handles it.
    let onAbort = (): void => undefined;
    const aborted = new Promise<never>((_resolve, reject) => {
      onAbort = (): void => {
        if (!started) reject(abortError());
      };
    });
    signal.addEventListener('abort', onAbort);
    try {
      return await Promise.race([work, aborted]);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }

  // Not queued, so it answers even while a run is busy. Waits at most healthTimeoutMs after the last
  // byte of the compiler's download and never kills the compiler, since a run may be using it.
  async health({ onProgress }: HealthOptions = {}): Promise<RunnerHealth> {
    const outcome = await this.#compiler.request(
      { type: 'version', id: this.#id() },
      this.#healthTimeoutMs,
      undefined,
      onProgress,
    );
    if (outcome.kind !== 'reply') return { ok: false, compiler: null };
    const { msg } = outcome;
    if (isRecord(msg) && msg.type === 'version' && typeof msg.version === 'string') {
      return { ok: true, compiler: msg.version };
    }
    logInternal('compiler', unexpected(msg).detail);
    return { ok: false, compiler: null };
  }

  // Loads the compiler ahead of the first run. Failures are left for run() and health() to report.
  async warmup(): Promise<void> {
    await this.#enqueue(() => this.#compile(WARMUP_CODE, 'O0', 'c'));
  }

  dispose(): void {
    this.#disposed = true;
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
    const { compile, wasm } = await this.#compile(req.code, req.optLevel ?? 'O0', req.language ?? 'c', signal);
    this.#assertLive();
    if (wasm === null) return { compile, results: [] };
    if (req.tests === undefined) {
      const args = req.args ?? argsOf(req.code);
      const result = await this.#exec(wasm, { stdin: req.stdin ?? '', args, files: dataFiles(req.code) }, signal);
      this.#assertLive();
      return { compile, results: [{ passed: null, ...result }] };
    }
    const results: TestRunResult[] = [];
    const execStart = performance.now();
    let timedOut = false;
    // The texts beside the code are for the learner to try things with: a test brings its own.
    for (const test of req.tests) {
      // After one timeout the rest would most likely time out too; skip them instead of waiting.
      // The deadline is checked only before a test starts, never mid-test.
      if (timedOut || performance.now() - execStart >= this.#runDeadlineMs) {
        timedOut = true;
        results.push({ passed: false, ...TIMED_OUT, durationMs: 0 });
        continue;
      }
      const result = await this.#exec(wasm, { ...test, files: test.files ?? {} }, signal);
      this.#assertLive();
      timedOut = result.outcome === 'timeout';
      const passed =
        result.outcome === 'ok' &&
        compareOutput(result.stdout, test.expected, test.mode) &&
        wrongFiles(test, result.files).length === 0;
      results.push({ passed, ...result });
    }
    return { compile, results };
  }

  // A run still in progress when dispose() is called must not report a result.
  #assertLive(): void {
    if (this.#disposed) throw disposedError();
  }

  async #compile(code: string, opt: OptLevel, language: Language, signal?: AbortSignalLike): Promise<CompileResult> {
    const started = performance.now();
    const outcome = await this.#compiler.request(
      { type: 'compile', id: this.#id(), code, opt, language },
      this.#compileTimeoutMs,
      signal,
    );
    const durationMs = performance.now() - started;
    if (outcome.kind === 'timeout') {
      const message = `${COMPILE_TIMEOUT_PREFIX}${this.#compileTimeoutMs / 1000}초 안에 끝나지 않아 중단했습니다.`;
      this.#compiler.kill(message);
      return failedCompile(message, durationMs);
    }
    if (outcome.kind === 'failed') return failedCompile(`${COMPILER_ERROR_PREFIX}${outcome.message}`, durationMs);
    const checked = checkCompiled(outcome.msg);
    if (!checked.ok) {
      logInternal('compiler', checked.detail);
      return failedCompile(`${COMPILER_ERROR_PREFIX}${INTERNAL_ERROR_MESSAGE}`, durationMs);
    }
    const { compile, wasm } = checked.value;
    return { compile: { ...compile, durationMs }, wasm };
  }

  async #exec(wasm: Uint8Array, { stdin, args, files }: Given, signal?: AbortSignalLike): Promise<ExecOutcome> {
    const started = performance.now();
    const given: Given = { stdin: stdin.replaceAll('\r\n', '\n'), args, files };
    const outcome = await this.#executor.request(
      { type: 'exec', id: this.#id(), wasm, given },
      this.#execTimeoutMs,
      signal,
    );
    const durationMs = performance.now() - started;
    if (outcome.kind === 'timeout') {
      this.#executor.kill(EXEC_TIMEOUT_MESSAGE);
      return { ...TIMED_OUT, durationMs };
    }
    if (outcome.kind === 'failed') return executorCrash(outcome.message, durationMs);
    const checked = checkExecuted(outcome.msg);
    if (!checked.ok) {
      logInternal('executor', checked.detail);
      return executorCrash(INTERNAL_ERROR_MESSAGE, durationMs);
    }
    const { outcome: kind, stdout, stderr, exitCode, crashReason, leak, files: left } = checked.value;
    const result: ExecOutcome = { outcome: kind, stdout, stderr, exitCode, durationMs };
    if (crashReason !== undefined) result.crashReason = crashReason;
    if (leak !== undefined) result.leak = leak;
    if (left !== undefined) result.files = left;
    return result;
  }
}
