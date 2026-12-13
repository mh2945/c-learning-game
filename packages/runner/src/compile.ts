import { OPT_LEVELS, RUN_LIMITS, filesOf, isData, type Diagnostic, type Language, type OptLevel } from '@clg/core';
import { CPP_RUNTIME } from './cpp-runtime.ts';
import { diagnostic, parseDiagnostics } from './diagnostics.ts';
import { AHEAD, CLANG_PACKAGE_VERSION, CPP_OBJECT, LIMITS, MEMORY_OBJECT, NAMES_FILE, QUIET_FILE, aheadArgs, clangArgs } from './limits.ts';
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

type Files = Record<string, string | Uint8Array>;

const COMMAND: Readonly<Record<Language, 'clang' | 'clang++'>> = { c: 'clang', cpp: 'clang++' };

/** Runs clang over `files` for the one file `output`; null when it makes none. */
async function runClang(language: Language, args: string[], files: Files, output: string): Promise<{ made: Uint8Array | null; text: string }> {
  const clang = await loadCompiler();
  // A learner's macros can make clang print megabytes; keep the text bounded before parsing.
  const stderr = textCollector(LIMITS.compileStderrMaxChars);
  let made: Uint8Array | null = null;
  try {
    const tree = await clang.commands[COMMAND[language]](args, files, {
      stdout: null,
      stderr: (bytes: Uint8Array | null) => stderr.write(bytes),
    });
    const file = tree?.[output];
    if (file instanceof Uint8Array) made = file;
  } catch (e) {
    if (!(e instanceof clang.Exit)) throw e;
  }
  return { made, text: stderr.text() };
}

/** Compiles a file of our own; that it does not is our mistake, not a learner's. */
async function compileOwn(language: Language, args: string[], files: Files, output: string): Promise<Uint8Array> {
  const { made, text } = await runClang(language, ['--target=wasm32-wasip1', ...args, '-o', output], files, output);
  if (made === null) throw new Error(`${output} does not compile: ${text}`);
  return made;
}

// The memory checker's part inside the program, compiled once for all of them.
const loadMemoryObject = cacheUntilRejected(() =>
  compileOwn('c', ['-std=c11', '-Os', '-fno-builtin', '-c', 'memory.c'], { 'memory.c': MEMORY_RUNTIME }, MEMORY_OBJECT),
);

/**
 * What a C++ program needs compiled ahead: our runtime, and AHEAD's header for each level. They take seconds to make,
 * so they are made when the game is built and loaded from there.
 */
export const CPP_PARTS = [CPP_OBJECT, ...OPT_LEVELS.map((opt) => `${opt}.pch` as const)] as const;
export type CppPart = (typeof CPP_PARTS)[number];

const RUNTIME_ARGS = ['-std=c++17', '-Os', '-fwasm-exceptions', '-c', 'cpp.cpp'];

export async function compileCppPart(part: CppPart): Promise<Uint8Array> {
  if (part === CPP_OBJECT) return compileOwn('cpp', RUNTIME_ARGS, { 'cpp.cpp': CPP_RUNTIME }, CPP_OBJECT);
  const files = { [AHEAD.source]: AHEAD.text, [QUIET_FILE.name]: QUIET_FILE.text };
  return compileOwn('cpp', aheadArgs(part.slice(0, -'.pch'.length) as OptLevel), files, AHEAD.file);
}

/** Everything that decides how the parts come out. */
export const cppPartsRecipe = (): string =>
  JSON.stringify([CLANG_PACKAGE_VERSION, RUNTIME_ARGS, CPP_RUNTIME, AHEAD, QUIET_FILE, OPT_LEVELS.map(aheadArgs)]);

/**
 * Where the parts come from: null for one that is not there. Without one, or when it does not arrive this time, a C++
 * compile is only slower.
 */
let loadCppPart: (part: CppPart) => Promise<Uint8Array | null> = () => Promise.resolve(null);
export function provideCppParts(load: (part: CppPart) => Promise<Uint8Array | null>): void {
  loadCppPart = load;
}

const loadCppObject = cacheUntilRejected(
  async () => (await loadCppPart(CPP_OBJECT).catch(() => null)) ?? compileCppPart(CPP_OBJECT),
);
const loadedAhead = new Map<OptLevel, () => Promise<Uint8Array | null>>(
  OPT_LEVELS.map((opt) => [opt, cacheUntilRejected(() => loadCppPart(`${opt}.pch`))]),
);

const INCLUDES_AHEAD = new RegExp(`^[ \\t]*#[ \\t]*include[ \\t]*<${AHEAD.header}>`, 'm');

const REFUSED = /\b(?:precompiled|PCH|AST) file\b/i;

/** `code` is a program of one file or of several (files.ts in core). */
export async function compileProgram(code: string, opt: OptLevel = 'O0', language: Language = 'c'): Promise<CompileOutput> {
  await loadCompiler();
  const sources = filesOf(code, language);
  const several = sources.length > 1;
  const compiled = sources.filter(({ name }) => /\.c(?:pp)?$/.test(name));
  const files: Files = {};
  if (language === 'c') files[NAMES_FILE.name] = NAMES_FILE.text;
  else {
    files[CPP_OBJECT] = await loadCppObject();
    files[QUIET_FILE.name] = QUIET_FILE.text;
  }
  // clang reads it into every file it compiles, so each of them must ask for the header itself.
  const ahead = language === 'cpp' && compiled.every(({ text }) => INCLUDES_AHEAD.test(text)) ? ((await loadedAhead.get(opt)?.().catch(() => null)) ?? null) : null;
  if (ahead !== null) {
    files[AHEAD.file] = ahead;
    files[AHEAD.source] = AHEAD.text;
  }
  for (const { name, text } of sources) if (!isData(name)) files[name] = text;
  if (opt !== 'O2') {
    files[UB_SYMBOLS_FILE.name] = UB_SYMBOLS_FILE.text;
    files[MEMORY_OBJECT] = await loadMemoryObject();
  }
  const start = performance.now();
  const compile = (withAhead: boolean): ReturnType<typeof runClang> =>
    runClang(language, clangArgs(opt, compiled.map((f) => f.name), language, withAhead), files, 'main.wasm');
  let { made: wasm, text } = await compile(ahead !== null);
  // clang refuses a precompiled header that does not fit (another build of the compiler, half a file).
  if (wasm === null && ahead !== null && REFUSED.test(text)) ({ made: wasm, text } = await compile(false));
  if (wasm !== null && [...functionNames(wasm).values()].includes(MISSING_MAIN_STUB)) {
    const diagnostics = parseDiagnostics(text, true, { language, several, sources }).slice(0, RUN_LIMITS.maxDiagnostics - 1);
    diagnostics.push(diagnostic(0, 0, 'error', 'undefined symbol: main'));
    return { ok: false, wasm: null, diagnostics, durationMs: performance.now() - start };
  }
  const ok = wasm !== null;
  return { ok, wasm, diagnostics: parseDiagnostics(text, ok, { language, several, sources }), durationMs: performance.now() - start };
}

/** A program in C. */
export const compileC = (code: string, opt: OptLevel = 'O0'): Promise<CompileOutput> => compileProgram(code, opt, 'c');

// Waits for everything a first run in C needs, so that health() also warms it up.
export async function compilerVersion(): Promise<string> {
  const mod: Record<string, unknown> = { ...(await loadCompiler()) };
  await loadMemoryObject();
  if (typeof mod.version !== 'string') throw new Error('@yowasp/clang does not export a version');
  return `clang ${mod.version}`;
}
