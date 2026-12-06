import { LIMITS } from './limits.ts';
import { OutputLimitExceeded, ProcExit, createWasi } from './wasi.ts';
import { describeTrap } from './trap.ts';

export interface ExecResult {
  outcome: 'ok' | 'crash' | 'output-limit';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  crashReason?: string;
  durationMs: number;
}

const WASI_MODULE = 'wasi_snapshot_preview1';
const ENOSYS = 52;

// The program's __stack_pointer as u32, when the module exports it (clangArgs makes the linker do so).
function stackPointerOf(instance: WebAssembly.Instance | undefined): number | undefined {
  const sp = instance?.exports.__stack_pointer;
  return sp instanceof WebAssembly.Global && typeof sp.value === 'number' ? sp.value >>> 0 : undefined;
}

export function executeWasm(
  module: WebAssembly.Module,
  stdin: string,
  opts: { outputLimitBytes?: number } = {},
): ExecResult {
  const started = performance.now();
  const wasi = createWasi({
    stdin: new TextEncoder().encode(stdin),
    outputLimitBytes: opts.outputLimitBytes ?? LIMITS.outputLimitBytes,
  });

  const finish = (
    outcome: ExecResult['outcome'],
    exitCode: number | null,
    crashReason?: string,
  ): ExecResult => {
    // The output limit can cut a multibyte character; decoding in stream mode without a final flush
    // drops that incomplete tail instead of turning it into U+FFFD.
    const decodeOpts = { stream: outcome === 'output-limit' };
    const result: ExecResult = {
      outcome,
      stdout: new TextDecoder().decode(wasi.stdoutBytes(), decodeOpts),
      stderr: new TextDecoder().decode(wasi.stderrBytes(), decodeOpts),
      exitCode,
      durationMs: performance.now() - started,
    };
    if (crashReason !== undefined) result.crashReason = crashReason;
    return result;
  };

  const wasiImports: Record<string, WebAssembly.ImportValue> = {};
  for (const imp of WebAssembly.Module.imports(module)) {
    if (imp.module !== WASI_MODULE || imp.kind !== 'function') {
      return finish('crash', null, `알 수 없는 실행 오류: 지원하지 않는 import ${imp.module}.${imp.name}`);
    }
    // Own properties only: a name like "toString" must not bind something from Object.prototype.
    const impl = Object.hasOwn(wasi.imports, imp.name)
      ? (wasi.imports as unknown as Record<string, unknown>)[imp.name]
      : undefined;
    wasiImports[imp.name] = typeof impl === 'function' ? (impl as WebAssembly.ImportValue) : () => ENOSYS;
  }

  let instance: WebAssembly.Instance | undefined;
  try {
    instance = new WebAssembly.Instance(module, { [WASI_MODULE]: wasiImports });
    const { memory, _start } = instance.exports;
    if (!(memory instanceof WebAssembly.Memory) || typeof _start !== 'function') {
      return finish('crash', null, '알 수 없는 실행 오류: memory 또는 _start export가 없습니다.');
    }
    wasi.bindMemory(memory);
    (_start as () => void)();
    return finish('ok', 0);
  } catch (err) {
    if (err instanceof ProcExit) return finish('ok', err.code);
    if (err instanceof OutputLimitExceeded) return finish('output-limit', null);
    return finish('crash', null, describeTrap(err, stackPointerOf(instance)));
  }
}
