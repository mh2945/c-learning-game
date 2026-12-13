import { describe, expect, it } from 'vitest';
import { aheadArgs, clangArgs } from './limits.ts';
import { WRAPPED_FUNCTIONS } from './memory-runtime.ts';

describe('clangArgs', () => {
  it('builds the O0 argument list in order', () => {
    expect(clangArgs('O0')).toEqual([
      '--target=wasm32-wasip1',
      '-std=c11',
      '-Wall',
      '-Wextra',
      '-fno-color-diagnostics',
      '-include',
      'clg-names.h',
      '-Wno-pragmas',
      '-O0',
      '-fsanitize=undefined,address',
      '-fno-sanitize-recover=all',
      '-Wl,--allow-undefined-file=ub.syms',
      '-fsanitize-address-use-after-return=always',
      '-gline-tables-only',
      '-finstrument-function-entry-bare',
      ...WRAPPED_FUNCTIONS.map((name) => `-Wl,--wrap=${name}`),
      '-Wl,-z,stack-size=10878976',
      'memory.o',
      '-Wl,--max-memory=67108864',
      '-Wl,--stack-first',
      '-Wl,--export=__stack_pointer',
      '-Wl,--export=__stack_high',
      '-Wl,--export-if-defined=__stdio_exit',
      'main.c',
      '-o',
      'main.wasm',
    ]);
  });

  it('compiles C++ with exceptions, the same checks and our runtime, and keeps C as it is', () => {
    const args = clangArgs('O0', undefined, 'cpp');
    expect(args).toEqual(expect.arrayContaining(['-std=c++17', '-fwasm-exceptions', '-fsanitize=undefined,address', 'memory.o', 'cpp.o', 'main.cpp']));
    expect(args).not.toContain('clg-names.h');
    expect(clangArgs('O2', undefined, 'cpp').join(' ')).not.toMatch(/sanitize|HARDENING|memory\.o/);
    expect(clangArgs('O0').join(' ')).not.toMatch(/c\+\+|exceptions|cpp/);
  });

  it('compiles the header ahead as the programs that use it', () => {
    // What clang compares when it loads one: the language, the checks and the macros.
    const matters = (args: readonly string[]): string[] => args.filter((a) => /^-(std|f|O|D|g)/.test(a) && !/pch/.test(a));
    for (const opt of ['O0', 'O2', 'trap'] as const) {
      expect(matters(aheadArgs(opt)), opt).toEqual(matters(clangArgs(opt, undefined, 'cpp', true)));
    }
  });

  it('passes every source file on, in place of main.c alone', () => {
    expect(clangArgs('O2', ['gate.c', 'main.c']).slice(-4)).toEqual(['gate.c', 'main.c', '-o', 'main.wasm']);
  });

  it('adds -O2 and -Werror for O2 without -O0', () => {
    const args = clangArgs('O2');
    expect(args).toContain('-O2');
    expect(args).toContain('-Werror');
    expect(args).not.toContain('-O0');
    expect(args).toContain('-Wl,-z,stack-size=1048576');
    expect(args.join(' ')).not.toMatch(/sanitize|wrap|memory\.o/);
  });

  it('checks behaviour and memory at the trap level and leaves warnings alone', () => {
    const args = clangArgs('trap');
    expect(args).toContain('-O2');
    expect(args).toContain('-fsanitize=undefined,address,local-bounds');
    expect(args).toContain('-fno-sanitize-recover=all');
    expect(args).toContain('-ftrivial-auto-var-init=pattern');
    expect(args).not.toContain('-Werror');
    expect(args).not.toContain('-O0');
  });
});
