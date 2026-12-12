import { RUN_LIMITS, type Diagnostic, type OptLevel } from '@clg/core';
import { diagnostic, parseDiagnostics } from './diagnostics.ts';
import { LIMITS, clangArgs } from './limits.ts';
import { UB_SYMBOLS_FILE } from './undefined.ts';
import { functionNames } from './wasm-names.ts';

export interface CompileOutput {
  ok: boolean;
  wasm: Uint8Array | null;
  diagnostics: Diagnostic[];
  durationMs: number;
}

type ClangModule = typeof import('@yowasp/clang');

// When nothing defines main, wasm-ld still links: it resolves the weak reference from the C runtime
// to a stub that traps. Its entry in the name section is the only trace of that.
const MISSING_MAIN_STUB = 'undefined_weak:main';

// Memoizes an async load. A load that fails is forgotten, so the next call tries again.
export function cacheUntilRejected<T>(load: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | undefined;
  return () => {
    if (cached === undefined) {
      const attempt = load().catch((err: unknown) => {
        if (cached === attempt) cached = undefined;
        throw err;
      });
      cached = attempt;
    }
    return cached;
  };
}

// Decodes a byte stream into text, keeping at most `maxChars` characters and ignoring the rest.
export function textCollector(maxChars: number): { write(bytes: Uint8Array | null): void; text(): string } {
  const decoder = new TextDecoder();
  let text = '';
  const append = (more: string): void => {
    if (text.length < maxChars) text = (text + more).slice(0, maxChars);
  };
  return {
    write(bytes) {
      if (text.length >= maxChars) return;
      append(bytes === null ? decoder.decode() : decoder.decode(bytes, { stream: true }));
    },
    text() {
      append(decoder.decode());
      return text;
    },
  };
}

// One shared load of the compiler: the @yowasp/clang module and its ~100 MB of wasm and resource
// files, which it otherwise fetches on the first clang run. The first fetch also ignores
// options.fetchProgress and logs download progress to the console (visible from workers), so it
// runs once here with a silent callback. compilerVersion() waits for this too, so health() fails
// when the resources cannot load.
const loadCompiler = cacheUntilRejected(async (): Promise<ClangModule> => {
  const clang = await import('@yowasp/clang');
  await clang.commands.clang(undefined, {}, { fetchProgress: () => {} });
  return clang;
});

export async function compileC(code: string, opt: OptLevel = 'O0'): Promise<CompileOutput> {
  const start = performance.now();
  const clang = await loadCompiler();
  // A learner's macros can make clang print megabytes; keep the text bounded before parsing.
  const stderr = textCollector(LIMITS.compileStderrMaxChars);
  let wasm: Uint8Array | null = null;
  try {
    const tree = await clang.commands.clang(clangArgs(opt), { 'main.c': code, [UB_SYMBOLS_FILE.name]: UB_SYMBOLS_FILE.text }, {
      stdout: null,
      stderr: (bytes: Uint8Array | null) => stderr.write(bytes),
    });
    const file = tree?.['main.wasm'];
    if (file instanceof Uint8Array) wasm = file;
  } catch (e) {
    if (!(e instanceof clang.Exit)) throw e;
  }
  const text = stderr.text();
  if (wasm !== null && functionNames(wasm).includes(MISSING_MAIN_STUB)) {
    const diagnostics = parseDiagnostics(text, true).slice(0, RUN_LIMITS.maxDiagnostics - 1);
    diagnostics.push(diagnostic(0, 0, 'error', 'undefined symbol: main'));
    return { ok: false, wasm: null, diagnostics, durationMs: performance.now() - start };
  }
  const ok = wasm !== null;
  return { ok, wasm, diagnostics: parseDiagnostics(text, ok), durationMs: performance.now() - start };
}

export async function compilerVersion(): Promise<string> {
  const mod: Record<string, unknown> = { ...(await loadCompiler()) };
  if (typeof mod.version !== 'string') throw new Error('@yowasp/clang does not export a version');
  return `clang ${mod.version}`;
}
