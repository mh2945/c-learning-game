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
    const decoder = new TextDecoder();
    const result: ExecResult = {
      outcome,
      stdout: decoder.decode(wasi.stdoutBytes()),
      stderr: decoder.decode(wasi.stderrBytes()),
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
    const impl = (wasi.imports as unknown as Record<string, unknown>)[imp.name];
    wasiImports[imp.name] = typeof impl === 'function' ? (impl as WebAssembly.ImportValue) : () => ENOSYS;
  }

  try {
    const instance = new WebAssembly.Instance(module, { [WASI_MODULE]: wasiImports });
    const { memory, _start } = instance.exports;
    if (!(memory instanceof WebAssembly.Memory) || typeof _start !== 'function') {
      return finish('crash', null, '알 수 없는 실행 오류: memory 또는 _start export가 없습니다');
    }
    wasi.bindMemory(memory);
    (_start as () => void)();
    return finish('ok', 0);
  } catch (err) {
    if (err instanceof ProcExit) return finish('ok', err.code);
    if (err instanceof OutputLimitExceeded) return finish('output-limit', null);
    return finish('crash', null, describeTrap(err));
  }
}
