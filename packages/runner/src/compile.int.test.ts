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
});
