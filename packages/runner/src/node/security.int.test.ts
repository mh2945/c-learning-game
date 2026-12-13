import { existsSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

const runner = createNodeRunner();
beforeAll(() => runner.warmup());
afterAll(() => runner.dispose());

async function runOnce(code: string, extra: { stdin?: string; optLevel?: 'O0' | 'O2' } = {}) {
  const res = await runner.run({ code, ...extra });
  expect(res.compile.ok, JSON.stringify(res.compile.diagnostics)).toBe(true);
  const r = res.results[0];
  if (r === undefined) throw new Error('no result');
  return r;
}

const prog = (body: string, inc = '#include <stdio.h>\n#include <stdlib.h>\n') => `${inc}int main(int argc, char **argv){ (void)argc; (void)argv;\n${body}\nreturn 0; }\n`;

describe('runner sandbox security (real worker + clang)', () => {
  it('a real file does not open, by whatever path', async () => {
    const real = import.meta.filename.replaceAll('\\', '/');
    expect(existsSync(real)).toBe(true);
    const paths = ['/etc/passwd', 'C:/Windows/win.ini', 'package.json', '../package.json', './package.json', real];
    const open = paths.map((path) => `puts(fopen(${JSON.stringify(path)}, "r") ? "open" : "NULL");`).join('\n');
    const r = await runOnce(prog(open));
    expect(r).toMatchObject({ outcome: 'ok', stdout: 'NULL\n'.repeat(paths.length) });
  });

  it('a file the program writes is not written on the computer', async () => {
    const before = readdirSync('.');
    const r = await runOnce(prog('FILE *f = fopen("clg-sandbox-test.txt", "w"); fputs("x", f); fclose(f);'));
    expect(r).toMatchObject({ outcome: 'ok', files: [{ name: 'clg-sandbox-test.txt', size: 1, text: 'x' }] });
    expect(readdirSync('.')).toEqual(before);
  });

  it('system() fails to link', async () => {
    const res = await runner.run({ code: prog('system("echo hi");') });
    expect(res.compile.ok).toBe(false);
    expect(res.compile.diagnostics.some((d) => d.message === 'undefined symbol: system')).toBe(true);
    expect(res.results).toEqual([]);
  });

  it('getenv returns NULL', async () => {
    const r = await runOnce(prog('puts(getenv("PATH") ? "set" : "NULL");'));
    expect(r.stdout).toBe('NULL\n');
  });

  it('argc is 1', async () => {
    const r = await runOnce(prog('printf("%d\\n", argc);').replace('(void)argc; ', ''));
    expect(r.stdout).toBe('1\n');
  });

  it('stops an output flood at 65536 bytes', async () => {
    const r = await runOnce(prog('for (;;) fputs("0123456789abcdef", stdout);'));
    expect(r.outcome).toBe('output-limit');
    expect(new TextEncoder().encode(r.stdout).length).toBe(65536);
  });

  it('huge malloc returns NULL', async () => {
    const r = await runOnce(prog('void *p = malloc(1024u*1024u*1024u); puts(p ? "ok" : "NULL");'));
    expect(r.stdout).toBe('NULL\n');
  });

  it('explains out-of-bounds memory access', async () => {
    const r = await runOnce(prog('*(volatile int*)0x7ffffff0 = 1;'));
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toMatch(/^메모리 접근 위반/);
  });

  it('explains division by zero', async () => {
    const r = await runOnce(prog('volatile int z = 0; printf("%d", 5 / z);'));
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toMatch(/^0으로 나눔/);
  });

  it('explains stack overflow', async () => {
    const code = 'int f(int n){ volatile char b[64]; b[0]=(char)n; return f(n+1)+b[0]; }\nint main(void){ return f(0); }\n';
    const r = await runOnce(code);
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toMatch(/^스택 오버플로/);
  });

  it('explains a local array too big for the stack as stack overflow', async () => {
    const r = await runOnce(prog('int a[300000]; a[0] = 1; printf("%d\\n", a[0]);'));
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toMatch(/^스택 오버플로/);
  });

  it('keeps output printed before a crash', async () => {
    const r = await runOnce(prog('printf("before\\n"); volatile int z = 0; printf("%d", 5 / z);'));
    expect(r).toMatchObject({ outcome: 'crash', stdout: 'before\n' });
    expect(r.crashReason).toMatch(/^0으로 나눔/);
  });

  it('times out an infinite loop within bounds, then recovers', async () => {
    const r = await runOnce('int main(void){ for(;;){} }\n');
    expect(r.outcome).toBe('timeout');
    expect(r.durationMs).toBeGreaterThanOrEqual(1_900);
    expect(r.durationMs).toBeLessThanOrEqual(5_000);
    const again = await runOnce(prog('puts("again");'));
    expect(again).toMatchObject({ outcome: 'ok', stdout: 'again\n' });
  });

  it('prints Korean as-is', async () => {
    const r = await runOnce(prog('printf("안녕하세요\\n");'));
    expect(r.stdout).toBe('안녕하세요\n');
  });

  it('scanf with no input finishes instead of hanging', async () => {
    const r = await runOnce(prog('int n = 7; int got = scanf("%d", &n); printf("%d %d\\n", got, n);'));
    expect(r).toMatchObject({ outcome: 'ok', stdout: '-1 7\n' });
  });

  it('O2 turns warnings into compile failure', async () => {
    const res = await runner.run({ code: 'int main(void){ int x; return x; }\n', optLevel: 'O2' });
    expect(res.compile.ok).toBe(false);
  });
});
