import { MAIN_FILE, type Language, type OptLevel } from '@clg/core';
import { TERMINATE, UNCAUGHT_EXPORT } from './cpp-runtime.ts';
import { MEMORY_LAYOUT, WRAPPED_FUNCTIONS } from './memory-runtime.ts';
import { UB_SYMBOLS_FILE } from './undefined.ts';

export const LIMITS = {
  compileTimeoutMs: 15_000,
  execTimeoutMs: 2_000,
  outputLimitBytes: 65_536,
  maxMemoryBytes: MEMORY_LAYOUT.maxMemoryBytes,
  stackSizeBytes: 1_048_576,
  // Compiler stderr kept for parsing; the rest is dropped inside the compiler worker.
  compileStderrMaxChars: 65_536,
} as const;

export const CLANG_PACKAGE_VERSION = '22.0.0-git20695-13';

/** The compiled memory-runtime.ts, linked into every checked program. */
export const MEMORY_OBJECT = 'memory.o';

/**
 * Included before every source file. The C library reads and writes through functions named read and writev, so a program with
 * its own function of that name would break scanf and printf. The pragma gives the program's another name in the object
 * file only: messages still show what the learner wrote.
 */
export const NAMES_FILE = {
  name: 'clg-names.h', // no learner's file can have this name (files.ts)
  text: ['read', 'writev'].map((name) => `#pragma redefine_extname ${name} clg_own_${name}\n`).join(''),
} as const;

/** The compiled cpp-runtime.ts, linked into every C++ program. */
export const CPP_OBJECT = 'cpp.o';

/**
 * Which code the checks leave alone: the C++ library's own templates. Checking them too takes a program of some
 * containers from one second to three, and what a learner does with what they return is checked where the learner does it.
 */
export const QUIET_FILE = { name: 'quiet.txt', text: 'src:*/c++/v1/*\n' } as const;

/** A header of the C++ library that is compiled ahead (compile.ts), since reading it takes most of a compile. */
export const AHEAD = { header: 'iostream', source: 'ahead.hpp', text: '#include <iostream>\n', file: 'ahead.pch' } as const;

const stackArg = (bytes: number): string => `-Wl,-z,stack-size=${bytes}`;

const CHECK_ARGS = [
  // The handlers of the undefined-behaviour checks never return, and the executor provides them (undefined.ts).
  '-fno-sanitize-recover=all',
  `-Wl,--allow-undefined-file=${UB_SYMBOLS_FILE.name}`,
  // The memory checker (memory-runtime.ts): a pointer to a local of a function that returned is caught too, and the
  // line table says where (lines.ts).
  '-fsanitize-address-use-after-return=always',
  '-gline-tables-only',
  '-finstrument-function-entry-bare',
  ...WRAPPED_FUNCTIONS.map((name) => `-Wl,--wrap=${name}`),
  // The checker keeps its marks below the stack, inside what the linker takes for the stack's own room.
  stackArg(MEMORY_LAYOUT.reservedBytes + LIMITS.stackSizeBytes),
  MEMORY_OBJECT,
];

const LEVEL_ARGS: Readonly<Record<OptLevel, readonly string[]>> = {
  // A learner's run: it stops where its behaviour is undefined (an index out of range, NULL, a signed overflow)
  // or leaves the memory it was given, and the executor says what happened on which line.
  O0: ['-O0', '-fsanitize=undefined,address', ...CHECK_ARGS],
  O2: ['-O2', '-Werror', stackArg(LIMITS.stackSizeBytes)],
  // For content checks: the same checks on the optimized program. Local variables start with a fixed pattern,
  // so a read of one that was never set changes the output.
  trap: ['-O2', '-fsanitize=undefined,address,local-bounds', '-ftrivial-auto-var-init=pattern', ...CHECK_ARGS],
};

const C_ARGS = [
  '-std=c11',
  '-Wall',
  '-Wextra',
  '-fno-color-diagnostics',
  '-include',
  NAMES_FILE.name,
  // Or the pragma would warn about a static function or a local variable of such a name.
  '-Wno-pragmas',
];

// A C++ function named read is not the C library's: no NAMES_FILE.
const CPP_ARGS = ['-std=c++17', '-Wall', '-Wextra', '-fno-color-diagnostics', '-fwasm-exceptions'];

/** For the two levels a learner's mistakes are looked for at: libc++ checks its own rules and says which one broke. */
const CPP_CHECK_ARGS = [
  `-fsanitize-ignorelist=${QUIET_FILE.name}`,
  // The one mode in which it calls __libcpp_verbose_abort with its words (cpp-runtime.ts).
  '-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_DEBUG',
];

const CPP_LINK_ARGS = [`-Wl,--wrap=${TERMINATE}`, `-Wl,--export-if-defined=${UNCAUGHT_EXPORT}`, CPP_OBJECT];

const isLinkArg = (arg: string): boolean => arg.startsWith('-Wl,') || arg.endsWith('.o');

/** What compiles AHEAD's header for `opt`: the same arguments as the programs that use it, or clang refuses it. */
export function aheadArgs(opt: OptLevel): string[] {
  return [
    ...CPP_ARGS,
    ...LEVEL_ARGS[opt].filter((arg) => !isLinkArg(arg)),
    ...(opt === 'O2' ? [] : CPP_CHECK_ARGS),
    // It is used in another process than it is made in, where the files have other dates.
    ...['-Xclang', '-fno-pch-timestamp'],
    '-fpch-instantiate-templates',
    ...['-x', 'c++-header', AHEAD.source],
  ];
}

/** `sources` are the files to compile and link together; `ahead`, whether AHEAD.file is there for them. */
export function clangArgs(
  opt: OptLevel,
  sources?: readonly string[],
  language: Language = 'c',
  ahead = false,
): string[] {
  return [
    '--target=wasm32-wasip1',
    ...(language === 'c' ? C_ARGS : CPP_ARGS),
    ...LEVEL_ARGS[opt],
    ...(language === 'c' ? [] : CPP_LINK_ARGS),
    ...(language === 'c' || opt === 'O2' ? [] : CPP_CHECK_ARGS),
    ...(ahead ? ['-include-pch', AHEAD.file] : []),
    `-Wl,--max-memory=${LIMITS.maxMemoryBytes}`,
    // The stack grows down towards address 0. The executor reads where it is and where it began after a trap,
    // to tell stack exhaustion from other out-of-bounds accesses (describeTrap).
    '-Wl,--stack-first',
    '-Wl,--export=__stack_pointer',
    '-Wl,--export=__stack_high',
    // Lets the executor write out what the program printed but stdio still held when it stopped.
    '-Wl,--export-if-defined=__stdio_exit',
    ...(sources ?? [MAIN_FILE[language]]),
    '-o',
    'main.wasm',
  ];
}
