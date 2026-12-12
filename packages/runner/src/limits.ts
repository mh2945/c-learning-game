import type { OptLevel } from '@clg/core';
import { UB_SYMBOLS_FILE } from './undefined.ts';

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

// The checks' handlers never return, and the executor provides them (undefined.ts).
const UB_LINK_ARGS = ['-fno-sanitize-recover=all', `-Wl,--allow-undefined-file=${UB_SYMBOLS_FILE.name}`];

const LEVEL_ARGS: Readonly<Record<OptLevel, readonly string[]>> = {
  // A learner's run: it stops where its behaviour is undefined (an index out of range, NULL, a signed overflow)
  // and the executor says what happened on which line (undefined.ts).
  O0: ['-O0', '-fsanitize=undefined', ...UB_LINK_ARGS],
  O2: ['-O2', '-Werror'],
  // For content checks: also finds the bounds behind a pointer or a malloc, which needs -O2. Local variables
  // start with a fixed pattern, so a read of one that was never set changes the output.
  trap: ['-O2', '-fsanitize=undefined,local-bounds', '-ftrivial-auto-var-init=pattern', ...UB_LINK_ARGS],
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
    // Lets the executor write out what the program printed but stdio still held when it stopped.
    '-Wl,--export-if-defined=__stdio_exit',
    'main.c',
    '-o',
    'main.wasm',
  ];
}
