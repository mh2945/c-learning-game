import type { LeftFile } from '@clg/core';
import { createDisk } from './disk.ts';
import { LIMITS } from './limits.ts';
import { OutputLimitExceeded, ProcExit, createWasi } from './wasi.ts';
import { LibraryStop, describeLibrary, watchThrows } from './cpp-words.ts';
import { hasSeveralSources, isCpp, placeOf, placeText } from './lines.ts';
import { MemoryError, describeMemory, memoryImports, watchLeaks } from './memory.ts';
import type { Given } from './protocol.ts';
import { watchStops } from './stop.ts';
import { describeAssert, describeTrap, isAbort, type StackState } from './trap.ts';
import { UB_IMPORT_MODULE, UndefinedBehaviour, describeUndefined, undefinedImports } from './undefined.ts';

export interface ExecResult {
  outcome: 'ok' | 'crash' | 'output-limit';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  crashReason?: string;
  /** What a program that came to its end never gave back (memory: a checked run only) or never closed. */
  leak?: string;
  /** The files it made or changed, unless there are none. */
  files?: LeftFile[];
  durationMs: number;
}

const WASI_MODULE = 'wasi_snapshot_preview1';
const ENOSYS = 52;

// The program's stack, when the module exports where it is (clangArgs makes the linker do so).
function stackOf(instance: WebAssembly.Instance | undefined): StackState | undefined {
  const read = (name: string): number | undefined => {
    const global = instance?.exports[name];
    return global instanceof WebAssembly.Global && typeof global.value === 'number' ? global.value >>> 0 : undefined;
  };
  const pointer = read('__stack_pointer');
  const high = read('__stack_high');
  return pointer === undefined || high === undefined ? undefined : { pointer, high };
}

/** A C++ exception that has left main. Engines before WebAssembly's exceptions know no such thing. */
const isThrown = (err: unknown): boolean => {
  const { Exception } = WebAssembly as { Exception?: new (...args: never[]) => unknown };
  return Exception !== undefined && err instanceof Exception;
};

function memoryOf(instance: WebAssembly.Instance | undefined): ArrayBufferLike | undefined {
  const memory = instance?.exports.memory;
  return memory instanceof WebAssembly.Memory ? memory.buffer : undefined;
}

// Writes out the text stdio still holds, such as a line without its end. A real program that stops here
// loses it, but a learner needs to see how far the program got.
function flushStdio(instance: WebAssembly.Instance | undefined): void {
  const flush = instance?.exports.__stdio_exit;
  if (typeof flush !== 'function') return;
  try {
    (flush as () => void)();
  } catch {
    // The program is over either way; what was written so far stays.
  }
}

function describeUnclosed(names: readonly string[]): string | undefined {
  // Names come from the program: shown cut, so that a sentence stays one.
  const shown = names.slice(0, 3).map((name) => (name.length > 40 ? `${name.slice(0, 40)}…` : name));
  const more = names.length > shown.length ? ` 외 ${names.length - shown.length}개` : '';
  return names.length === 0
    ? undefined
    : `닫지 않은 파일: ${shown.join(', ')}${more}. 다 쓴 파일은 fclose 함수로 닫으십시오.`;
}

/** `file`, the bytes `module` was compiled from, lets a reason name the line. */
export function executeWasm(
  module: WebAssembly.Module,
  given: Given,
  opts: { outputLimitBytes?: number; file?: Uint8Array } = {},
): ExecResult {
  const started = performance.now();
  const disk = createDisk(given.files);
  const wasi = createWasi({
    stdin: new TextEncoder().encode(given.stdin),
    outputLimitBytes: opts.outputLimitBytes ?? LIMITS.outputLimitBytes,
    args: given.args,
    disk,
  });

  const leaks = watchLeaks();
  const throws = watchThrows();
  const envImports: Readonly<Record<string, (...args: unknown[]) => unknown>> = {
    ...undefinedImports,
    ...memoryImports,
    ...leaks.imports,
    ...throws.imports,
  };
  const stops = watchStops();

  const finish = (
    outcome: ExecResult['outcome'],
    exitCode: number | null,
    crashReason?: string,
    left: LeftFile[] = disk.left(),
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
    const leaked = outcome === 'ok' ? [leaks.describe(opts.file), describeUnclosed(disk.stillOpen())] : [];
    const leak = leaked.filter((text) => text !== undefined).join(' ');
    if (leak !== '') result.leak = leak;
    if (left.length > 0) result.files = left;
    return result;
  };

  const imports: Record<string, Record<string, WebAssembly.ImportValue>> = { [WASI_MODULE]: {}, [UB_IMPORT_MODULE]: {} };
  for (const imp of WebAssembly.Module.imports(module)) {
    // Own properties only: a name like "toString" must not bind something from Object.prototype.
    const own = (from: object): ((...args: unknown[]) => unknown) | undefined =>
      imp.kind === 'function' && Object.hasOwn(from, imp.name) ? (from as typeof envImports)[imp.name] : undefined;
    const fn =
      imp.module === UB_IMPORT_MODULE
        ? own(envImports)
        : imp.module === WASI_MODULE && imp.kind === 'function'
          ? (own(wasi.imports) ?? (() => ENOSYS))
          : undefined;
    if (fn === undefined) {
      return finish('crash', null, `알 수 없는 실행 오류: 지원하지 않는 import ${imp.module}.${imp.name}`);
    }
    Object.assign(imports[imp.module] ?? {}, { [imp.name]: stops.ending(fn) });
  }

  let instance: WebAssembly.Instance | undefined;
  try {
    instance = new WebAssembly.Instance(module, imports);
    const { memory, _start } = instance.exports;
    if (!(memory instanceof WebAssembly.Memory) || typeof _start !== 'function') {
      return finish('crash', null, '알 수 없는 실행 오류: memory 또는 _start export가 없습니다.');
    }
    wasi.bindMemory(memory);
    (_start as () => void)();
    return finish('ok', 0);
  } catch (thrown) {
    const err = stops.first() ?? thrown;
    if (err instanceof ProcExit) return finish('ok', err.code);
    if (err instanceof OutputLimitExceeded) return finish('output-limit', null);
    // Read before the flush, which runs more of the program.
    const several = hasSeveralSources(opts.file);
    const cpp = isCpp(opts.file);
    const reason =
      err instanceof UndefinedBehaviour
        ? describeUndefined(err, memoryOf(instance), { several, cpp })
        : err instanceof MemoryError
          ? describeMemory(err.report, placeOf(err.stack, opts.file), cpp)
          : err instanceof LibraryStop
          ? describeLibrary(err, memoryOf(instance), opts.file)
          : isThrown(err)
          ? throws.describe(instance, memoryOf(instance), opts.file)
          : ((isAbort(err) ? describeAssert(new TextDecoder().decode(wasi.stderrBytes()), several) : undefined) ??
            describeTrap(err, stackOf(instance), err instanceof Error ? placeText(placeOf(err.stack, opts.file)) : '', cpp));
    // What was only on its way to a file is lost, as it would be on a real computer.
    const left = disk.left();
    flushStdio(instance);
    return finish('crash', null, reason, left);
  }
}
