import type { OptLevel } from '@clg/core';

export const LIMITS = {
  compileTimeoutMs: 15_000,
  execTimeoutMs: 2_000,
  outputLimitBytes: 65_536,
  maxMemoryBytes: 67_108_864,
  stackSizeBytes: 1_048_576,
  // Compiler stderr kept for parsing; the rest is dropped inside the compiler worker.
  compileStderrMaxChars: 65_536,
} as const;

export const CLANG_PACKAGE_VERSION = '22.0.0-git20695-13';

const LEVEL_ARGS: Readonly<Record<OptLevel, readonly string[]>> = {
  O0: ['-O0'],
  O2: ['-O2', '-Werror'],
  // For content checks: the program stops where its behaviour is undefined (an index out of range, NULL, a signed
  // overflow). Finding the bounds behind a pointer or a malloc needs -O2. Local variables start with a fixed
  // pattern, so a read of one that was never set changes the output. No sanitizer runtime exists for wasm,
  // hence the traps, which cannot say what went wrong.
  trap: ['-O2', '-fsanitize=undefined,local-bounds', '-fsanitize-trap=all', '-ftrivial-auto-var-init=pattern'],
};

export function clangArgs(opt: OptLevel): string[] {
  return [
    '--target=wasm32-wasip1',
    '-std=c11',
    '-Wall',
    '-Wextra',
    '-fno-color-diagnostics',
    ...LEVEL_ARGS[opt],
    `-Wl,--max-memory=${LIMITS.maxMemoryBytes}`,
    `-Wl,-z,stack-size=${LIMITS.stackSizeBytes}`,
    // Lets the executor read the stack pointer after a trap to tell stack exhaustion from other
    // out-of-bounds accesses (describeTrap).
    '-Wl,--export=__stack_pointer',
    'main.c',
    '-o',
    'main.wasm',
  ];
}
