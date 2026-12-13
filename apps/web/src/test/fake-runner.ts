import type {
  AbortSignalLike,
  CodeRunner,
  Diagnostic,
  HealthOptions,
  RunOptions,
  RunRequest,
  RunResponse,
  RunnerHealth,
  TestRunResult,
} from '@clg/core';

export const FAKE_COMPILER = 'clang version 22.0.0 (fake)';

export function runResult(partial: Partial<TestRunResult> = {}): TestRunResult {
  return { passed: null, stdout: '', stderr: '', exitCode: 0, outcome: 'ok', durationMs: 1, ...partial };
}

/** A compiled run with one result per stdout. `warnings` adds that many line-1 warnings. */
export function okResponse(
  stdouts: string[],
  opts: { passed?: (boolean | null)[]; warnings?: number } = {},
): RunResponse {
  const diagnostics: Diagnostic[] = Array.from({ length: opts.warnings ?? 0 }, (_, i) => ({
    line: 1,
    column: i + 1,
    severity: 'warning',
    message: `fake warning ${i + 1}`,
  }));
  return {
    compile: { ok: true, diagnostics, durationMs: 1 },
    results: stdouts.map((stdout, i) => runResult({ stdout, passed: opts.passed?.[i] ?? null })),
  };
}

export function compileFailure(diags: Diagnostic[]): RunResponse {
  return { compile: { ok: false, diagnostics: diags, durationMs: 1 }, results: [] };
}

/**
 * What the runner answers when its compiler worker failed (the wording is the runner's; `isCompilerFailure`
 * from `@clg/runner` tells it apart, and the runner's own tests pin that against real failures).
 */
export function compilerLost(): RunResponse {
  return compileFailure([{ line: 0, column: 0, severity: 'error', message: '컴파일러 오류: 내부 오류가 발생했습니다.' }]);
}

/** What the runner answers when a compile ran past its limit and the compiler worker was stopped. */
export function compileTimedOut(): RunResponse {
  return compileFailure([
    { line: 0, column: 0, severity: 'error', message: '컴파일이 15초 안에 끝나지 않아 중단했습니다.' },
  ]);
}

function abortError(): DOMException {
  return new DOMException('실행을 취소했습니다.', 'AbortError');
}

interface Deferred {
  promise: Promise<RunResponse>;
  resolve(resp: RunResponse): void;
}

function deferred(): Deferred {
  let resolve!: (resp: RunResponse) => void;
  const promise = new Promise<RunResponse>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/**
 * A `CodeRunner` for tests. Health answers `{ ok: true }` at once unless `setHealth` says otherwise;
 * runs answer with `respondWith`'s response, or are held by `deferNext()` until resolved.
 */
export class FakeRunner implements CodeRunner {
  readonly calls: { req: RunRequest; signal?: AbortSignalLike }[] = [];
  #health: RunnerHealth | 'never' = { ok: true, compiler: FAKE_COMPILER };
  #onProgress: HealthOptions['onProgress'];
  #respond: RunResponse | ((req: RunRequest) => RunResponse) = okResponse(['']);
  readonly #held: Deferred[] = [];

  /** `'never'` leaves every later `health()` pending forever. */
  setHealth(h: RunnerHealth | 'never'): void {
    this.#health = h;
  }

  respondWith(resp: RunResponse | ((req: RunRequest) => RunResponse)): void {
    this.#respond = resp;
  }

  /** Holds the next `run` until `resolve` is called (resolving before the run starts is fine too). */
  deferNext(): { resolve(resp: RunResponse): void } {
    const held = deferred();
    this.#held.push(held);
    return { resolve: held.resolve };
  }

  /** Tells whoever asked for the latest `health()` how much of the compiler has been downloaded. */
  download(fraction: number): void {
    this.#onProgress?.(fraction);
  }

  health(opts?: HealthOptions): Promise<RunnerHealth> {
    this.#onProgress = opts?.onProgress;
    const h = this.#health;
    return h === 'never' ? new Promise<RunnerHealth>(() => {}) : Promise.resolve(h);
  }

  run(req: RunRequest, opts?: RunOptions): Promise<RunResponse> {
    const signal = opts?.signal;
    this.calls.push(signal === undefined ? { req } : { req, signal });
    const respond = this.#respond;
    const source = this.#held.shift()?.promise ?? Promise.resolve(typeof respond === 'function' ? respond(req) : respond);
    if (signal === undefined) return source;
    if (signal.aborted) return Promise.reject(abortError());
    return new Promise<RunResponse>((resolve, reject) => {
      const onAbort = (): void => reject(abortError());
      signal.addEventListener('abort', onAbort);
      void source.then((resp) => {
        signal.removeEventListener('abort', onAbort);
        resolve(resp);
      });
    });
  }
}
