import { RUN_LIMITS, filesOf, isData, type Diagnostic, type OptLevel } from '@clg/core';
import { diagnostic, parseDiagnostics } from './diagnostics.ts';
import { LIMITS, MEMORY_OBJECT, NAMES_FILE, clangArgs } from './limits.ts';
import { MEMORY_RUNTIME } from './memory-runtime.ts';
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

// The memory checker's part inside the program, compiled once for all of them.
const loadMemoryObject = cacheUntilRejected(async (): Promise<Uint8Array> => {
  const clang = await loadCompiler();
  const stderr = textCollector(LIMITS.compileStderrMaxChars);
  const args = ['--target=wasm32-wasip1', '-std=c11', '-Os', '-fno-builtin', '-c', 'memory.c', '-o', MEMORY_OBJECT];
  try {
    const tree = await clang.commands.clang(args, { 'memory.c': MEMORY_RUNTIME }, {
      stdout: null,
      stderr: (bytes: Uint8Array | null) => stderr.write(bytes),
    });
    const object = tree?.[MEMORY_OBJECT];
    if (object instanceof Uint8Array) return object;
  } catch (e) {
    if (!(e instanceof clang.Exit)) throw e;
  }
  throw new Error(`the memory checker does not compile: ${stderr.text()}`);
});

/** `code` is a program of one file or of several (files.ts in core). */
export async function compileC(code: string, opt: OptLevel = 'O0'): Promise<CompileOutput> {
  const clang = await loadCompiler();
  const sources = filesOf(code);
  const several = sources.length > 1;
  const files: Record<string, string | Uint8Array> = { [NAMES_FILE.name]: NAMES_FILE.text };
  for (const { name, text } of sources) if (!isData(name)) files[name] = text;
  if (opt !== 'O2') {
    files[UB_SYMBOLS_FILE.name] = UB_SYMBOLS_FILE.text;
    files[MEMORY_OBJECT] = await loadMemoryObject();
  }
  const start = performance.now();
  // A learner's macros can make clang print megabytes; keep the text bounded before parsing.
  const stderr = textCollector(LIMITS.compileStderrMaxChars);
  let wasm: Uint8Array | null = null;
  try {
    const tree = await clang.commands.clang(clangArgs(opt, sources.map((f) => f.name).filter((name) => name.endsWith('.c'))), files, {
      stdout: null,
      stderr: (bytes: Uint8Array | null) => stderr.write(bytes),
    });
    const file = tree?.['main.wasm'];
    if (file instanceof Uint8Array) wasm = file;
  } catch (e) {
    if (!(e instanceof clang.Exit)) throw e;
  }
  const text = stderr.text();
  if (wasm !== null && [...functionNames(wasm).values()].includes(MISSING_MAIN_STUB)) {
    const diagnostics = parseDiagnostics(text, true, several).slice(0, RUN_LIMITS.maxDiagnostics - 1);
    diagnostics.push(diagnostic(0, 0, 'error', 'undefined symbol: main'));
    return { ok: false, wasm: null, diagnostics, durationMs: performance.now() - start };
  }
  const ok = wasm !== null;
  return { ok, wasm, diagnostics: parseDiagnostics(text, ok, several), durationMs: performance.now() - start };
}

// Waits for everything a first run needs, so that health() also warms it up.
export async function compilerVersion(): Promise<string> {
  const mod: Record<string, unknown> = { ...(await loadCompiler()) };
  await loadMemoryObject();
  if (typeof mod.version !== 'string') throw new Error('@yowasp/clang does not export a version');
  return `clang ${mod.version}`;
}
