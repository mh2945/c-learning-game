import type { Diagnostic, OptLevel } from '@clg/core';
import { parseDiagnostics } from './diagnostics.ts';
import { clangArgs } from './limits.ts';

export interface CompileOutput {
  ok: boolean;
  wasm: Uint8Array | null;
  diagnostics: Diagnostic[];
  durationMs: number;
}

type ClangModule = typeof import('@yowasp/clang');

let modulePromise: Promise<ClangModule> | undefined;

function loadClang(): Promise<ClangModule> {
  modulePromise ??= import('@yowasp/clang');
  return modulePromise;
}

export async function compileC(code: string, opt: OptLevel = 'O0'): Promise<CompileOutput> {
  const start = performance.now();
  const clang = await loadClang();
  // The clang driver's first resource fetch ignores options.fetchProgress and logs download
  // progress to the console (visible from workers), so fetch them quietly first. No-op once loaded.
  await clang.commands.clang(undefined, {}, { fetchProgress: () => {} });
  const decoder = new TextDecoder();
  let stderr = '';
  const options = {
    stdout: null,
    stderr: (bytes: Uint8Array | null): void => {
      stderr += bytes === null ? decoder.decode() : decoder.decode(bytes, { stream: true });
    },
  };
  let wasm: Uint8Array | null = null;
  try {
    const tree = await clang.commands.clang(clangArgs(opt), { 'main.c': code }, options);
    const file = tree?.['main.wasm'];
    if (file instanceof Uint8Array) wasm = file;
  } catch (e) {
    if (!(e instanceof clang.Exit)) throw e;
  }
  stderr += decoder.decode();
  const ok = wasm !== null;
  return {
    ok,
    wasm,
    diagnostics: parseDiagnostics(stderr, ok),
    durationMs: performance.now() - start,
  };
}

export async function compilerVersion(): Promise<string> {
  const mod: Record<string, unknown> = { ...(await loadClang()) };
  if (typeof mod.version !== 'string') throw new Error('@yowasp/clang does not export a version');
  return `clang ${mod.version}`;
}
