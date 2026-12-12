import { describe, expect, it } from 'vitest';
import { clangArgs } from './limits.ts';

describe('clangArgs', () => {
  it('builds the O0 argument list in order', () => {
    expect(clangArgs('O0')).toEqual([
      '--target=wasm32-wasip1',
      '-std=c11',
      '-Wall',
      '-Wextra',
      '-fno-color-diagnostics',
      '-O0',
      '-fsanitize=undefined',
      '-fno-sanitize-recover=all',
      '-Wl,--allow-undefined-file=ub.syms',
      '-Wl,--max-memory=67108864',
      '-Wl,-z,stack-size=1048576',
      '-Wl,--export=__stack_pointer',
      '-Wl,--export-if-defined=__stdio_exit',
      'main.c',
      '-o',
      'main.wasm',
    ]);
  });

  it('adds -O2 and -Werror for O2 without -O0', () => {
    const args = clangArgs('O2');
    expect(args).toContain('-O2');
    expect(args).toContain('-Werror');
    expect(args).not.toContain('-O0');
    expect(args.join(' ')).not.toContain('sanitize');
  });

  it('stops on undefined behaviour at the trap level and leaves warnings alone', () => {
    const args = clangArgs('trap');
    expect(args).toContain('-O2');
    expect(args).toContain('-fsanitize=undefined,local-bounds');
    expect(args).toContain('-fno-sanitize-recover=all');
    expect(args).toContain('-ftrivial-auto-var-init=pattern');
    expect(args).not.toContain('-Werror');
    expect(args).not.toContain('-O0');
  });
});
