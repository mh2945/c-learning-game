import { describe, expect, it } from 'vitest';
import { compileC } from './compile.ts';
import { executeWasm } from './execute.ts';

async function run(code: string, stdin = '') {
  const c = await compileC(code, 'O0');
  if (!c.wasm) throw new Error(`compile failed: ${JSON.stringify(c.diagnostics)}`);
  return executeWasm(new WebAssembly.Module(c.wasm as BufferSource), { stdin, files: {} });
}

describe('executeWasm (real clang)', () => {
  it('runs hello world', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ puts("hello"); return 0; }\n');
    expect(r).toMatchObject({ outcome: 'ok', stdout: 'hello\n', exitCode: 0 });
  });

  it('decodes UTF-8 output', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ printf("안녕 %d\\n", 3); return 0; }\n');
    expect(r.stdout).toBe('안녕 3\n');
  });

  const scan = '#include <stdio.h>\nint main(void){ int n; if (scanf("%d", &n) == 1) printf("got %d\\n", n); else puts("eof"); return 0; }\n';
  it('reads stdin with scanf', async () => {
    expect((await run(scan, '7\n')).stdout).toBe('got 7\n');
  });
  it('gives scanf EOF on empty stdin', async () => {
    expect((await run(scan, '')).stdout).toBe('eof\n');
  });

  it('separates stderr', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ fprintf(stderr, "e"); return 0; }\n');
    expect(r).toMatchObject({ outcome: 'ok', stderr: 'e', stdout: '' });
  });

  it('reports exit(3) as ok with exit code', async () => {
    const r = await run('#include <stdlib.h>\nint main(void){ exit(3); }\n');
    expect(r).toMatchObject({ outcome: 'ok', exitCode: 3 });
  });

  it('explains divide by zero and modulo by zero', async () => {
    const d = await run('int main(void){ volatile int z = 0; return 5 / z; }\n');
    expect(d.outcome).toBe('crash');
    expect(d.exitCode).toBeNull();
    expect(d.crashReason?.startsWith('0으로 나눔')).toBe(true);
    const m = await run('int main(void){ volatile int z = 0; return 5 % z; }\n');
    expect(m.crashReason?.startsWith('0으로 나눔')).toBe(true);
  });

  it('explains out-of-bounds writes', async () => {
    const r = await run('int main(void){ *(volatile int*)0x7ffffff0 = 1; return 0; }\n');
    expect(r.outcome).toBe('crash');
    expect(r.crashReason?.startsWith('메모리 접근 위반')).toBe(true);
  });

  it('says which assert stopped the program', async () => {
    const r = await run(`#include <assert.h>\nint average(int sum, int count) {\n  assert(count > 0);\n  return sum / count;\n}\nint main(void){ return average(3, 0); }\n`);
    expect(r).toMatchObject({ outcome: 'crash', stderr: 'Assertion failed: count > 0 (main.c: average: 3)\n' });
    expect(r.crashReason).toBe(
      'assert 실패: 3번째 줄에 적은 조건이 거짓입니다. 그 조건은 count > 0입니다. 어느 값이 잘못되었는지 여기에서부터 거슬러 올라가 보십시오.',
    );
  });

  it('explains abort()', async () => {
    const r = await run('#include <stdlib.h>\nint main(void){ abort(); }\n');
    expect(r.crashReason?.startsWith('비정상 종료')).toBe(true);
  });

  it('explains infinite recursion', async () => {
    const r = await run('int f(int n){ volatile char buf[64]; buf[0]=(char)n; return f(n+1)+buf[0]; }\nint main(void){ return f(0); }\n');
    expect(r.outcome).toBe('crash');
    expect(r.crashReason?.startsWith('스택 오버플로')).toBe(true);
  });

  it('explains a local array too big for the stack as stack overflow', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ int a[300000]; a[0] = 1; printf("%d\\n", a[0]); return 0; }\n');
    expect(r.outcome).toBe('crash');
    expect(r.crashReason?.startsWith('스택 오버플로')).toBe(true);
  });

  it('keeps output printed before a crash', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ printf("before\\n"); volatile int z = 0; return 5 / z; }\n');
    expect(r).toMatchObject({ outcome: 'crash', stdout: 'before\n' });
  });

  it('stubs an import name inherited from Object.prototype with ENOSYS', async () => {
    const r = await run(
      '#include <stdio.h>\n__attribute__((import_module("wasi_snapshot_preview1"), import_name("toString"))) int host_to_string(void);\nint main(void){ printf("%d\\n", host_to_string()); return 0; }\n',
    );
    expect(r).toMatchObject({ outcome: 'ok', stdout: '52\n' });
  });

  it('caps malloc at the memory limit', async () => {
    const r = await run('#include <stdio.h>\n#include <stdlib.h>\nint main(void){ void *p = malloc(100u*1024u*1024u); puts(p ? "ok" : "null"); return 0; }\n');
    expect(r.stdout).toBe('null\n');
  });

  it('has no file system', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ FILE *f = fopen("/etc/passwd","r"); puts(f ? "ok" : "null"); return 0; }\n');
    expect(r.stdout).toBe('null\n');
  });

  it('has no environment', async () => {
    const r = await run('#include <stdio.h>\n#include <stdlib.h>\nint main(void){ puts(getenv("PATH") ? "ok" : "null"); return 0; }\n');
    expect(r.stdout).toBe('null\n');
  });

  it('stops an output flood at the limit', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ for(;;) putchar(\'a\'); }\n');
    expect(r.outcome).toBe('output-limit');
    expect(r.exitCode).toBeNull();
    expect(r.stdout.length).toBe(65536);
  });

  it('drops a multibyte character cut by the output limit instead of decoding it as U+FFFD', async () => {
    const r = await run('#include <stdio.h>\nint main(void){ for(;;) fputs("가", stdout); }\n');
    expect(r.outcome).toBe('output-limit');
    // 65,536 = 3 x 21,845 + 1: the last kept byte starts a '가' that the limit cut off.
    expect(r.stdout).toBe('가'.repeat(21_845));
  });
});
