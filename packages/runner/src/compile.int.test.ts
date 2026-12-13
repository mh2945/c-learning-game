import { describe, expect, it } from 'vitest';
import { compileC, compilerVersion } from './compile.ts';

describe('compileC (real clang)', () => {
  it('compiles hello world to wasm', async () => {
    const r = await compileC('#include <stdio.h>\nint main(void){ puts("hi"); return 0; }\n');
    expect(r.ok).toBe(true);
    expect(r.diagnostics).toEqual([]);
    expect(Array.from(r.wasm?.subarray(0, 4) ?? [])).toEqual([0, 0x61, 0x73, 0x6d]);
  });

  it('reports a missing semicolon with a hint', async () => {
    const r = await compileC('#include <stdio.h>\nint main(void){ puts("hi") return 0; }\n');
    expect(r.ok).toBe(false);
    expect(r.wasm).toBeNull();
    expect(r.diagnostics[0]).toMatchObject({ line: 2, severity: 'error' });
    expect(r.diagnostics[0]?.hint).toBeTruthy();
  });

  it('warns on an unused variable but succeeds', async () => {
    const r = await compileC('int main(void){ int x = 1; return 0; }\n');
    expect(r.ok).toBe(true);
    expect(r.diagnostics.filter((d) => d.severity === 'warning').length).toBeGreaterThan(0);
  });

  it('fails to link system()', async () => {
    const r = await compileC('#include <stdlib.h>\nint main(void){ system("ping -t 127.0.0.1"); return 0; }\n');
    expect(r.ok).toBe(false);
    expect(r.diagnostics.some((d) => d.message === 'undefined symbol: system')).toBe(true);
  });

  it('treats warnings as errors at O2 only', async () => {
    const code = 'int main(void){ int x; return x; }\n';
    expect((await compileC(code, 'O0')).ok).toBe(true);
    expect((await compileC(code, 'O2')).ok).toBe(false);
  });

  it('reports the compiler version', async () => {
    expect(await compilerVersion()).toBe('clang 22.0.0-git20695-13');
  });

  it('caps the diagnostics of a macro that multiplies #pragma messages', async () => {
    // 128 pragma messages, each with a note per macro level: hundreds of diagnostics uncapped.
    const code = [
      '#define P _Pragma("message(\\"x\\")")',
      '#define P2 P P',
      '#define P4 P2 P2',
      '#define P8 P4 P4',
      '#define P16 P8 P8',
      '#define P32 P16 P16',
      '#define P64 P32 P32',
      '#define P128 P64 P64',
      'P128',
      'int main(void){ return 0; }',
      '',
    ].join('\n');
    const r = await compileC(code);
    expect(r.ok).toBe(true);
    expect(r.diagnostics).toHaveLength(100);
    expect(r.diagnostics.every((d) => d.message.length <= 500)).toBe(true);
  });

  const MAIN_HINT = 'main 함수가 없으므로, int main(void)나 int main(int argc, char *argv[]) 꼴로 작성하십시오.';
  it.each([
    ['a misspelled main', '#include <stdio.h>\nint mian(void){ printf("Hello\\n"); return 0; }\n'],
    ['a capitalized Main', '#include <stdio.h>\nint Main(void){ printf("Hello\\n"); return 0; }\n'],
    ['a file with only a comment', '/* TODO */\n'],
  ])('reports %s as a missing main', async (_name, code) => {
    for (const opt of ['O0', 'O2'] as const) {
      const r = await compileC(code, opt);
      expect(r.ok).toBe(false);
      expect(r.wasm).toBeNull();
      expect(r.diagnostics).toContainEqual({
        line: 0,
        column: 0,
        severity: 'error',
        message: 'undefined symbol: main',
        hint: MAIN_HINT,
      });
    }
  });

  it.each([
    ['int main(void)', 'int main(void){ return 0; }\n'],
    ['int main(int argc, char **argv)', 'int main(int argc, char **argv){ (void)argv; return argc - 1; }\n'],
    ['a main that prints the stub name', '#include <stdio.h>\nint main(void){ puts("undefined_weak:main"); return 0; }\n'],
  ])('still compiles %s', async (_name, code) => {
    for (const opt of ['O0', 'O2'] as const) {
      const r = await compileC(code, opt);
      expect(r.ok, JSON.stringify(r.diagnostics)).toBe(true);
      expect(r.wasm).not.toBeNull();
    }
  });
});
