import type { Language, OptLevel } from '@clg/core';
import type { CompileOutput } from './compile.ts';
import type { ExecResult } from './execute.ts';

// Messages between WasmCodeRunner (main thread) and its two workers. `id` pairs a reply with its request.
// `progress` has none: it is news of the compiler's own download, for everyone who waits on that worker; `alive` is the
// same for a file that only some programs need, which nobody is shown.
// The host checks every reply's shape before using it. An `error` reply's message is a detail for the
// console only (it can hold host paths); learners see fixed text instead.

export type ToCompiler =
  | { type: 'compile'; id: number; code: string; opt: OptLevel; language: Language }
  | { type: 'version'; id: number };

export type FromCompiler =
  | { type: 'compiled'; id: number; output: CompileOutput }
  | { type: 'version'; id: number; version: string }
  | { type: 'progress'; done: number; total: number }
  | { type: 'alive' }
  | { type: 'error'; id: number; message: string };

/** What a program is started with. */
export interface Given {
  stdin: string;
  args?: readonly string[] | undefined;
  files: Readonly<Record<string, string>>;
}

export type ToExecutor = { type: 'exec'; id: number; wasm: Uint8Array; given: Given };

export type FromExecutor =
  | { type: 'executed'; id: number; result: ExecResult }
  | { type: 'error'; id: number; message: string };

// One worker, whatever the environment (worker_threads in Node, Web Worker in the browser).
// An unexpected exit is reported through onError too; an exit caused by terminate() is not.
export interface WorkerPort {
  postMessage(msg: unknown): void;
  onMessage(cb: (msg: unknown) => void): void;
  onError(cb: (err: Error) => void): void;
  terminate(): void;
}

export interface WorkerFactory {
  compiler(): WorkerPort;
  executor(): WorkerPort;
}
