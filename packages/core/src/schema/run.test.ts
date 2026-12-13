import { describe, it, expect } from 'vitest';
import { diagnosticSchema, runRequestSchema, runResponseSchema, testRunResultSchema, RUN_LIMITS } from './run.ts';
import { fixedClock } from '../ports.ts';

const CODE = 'int main(void){return 0;}';

describe('run wire schema', () => {
  it('accepts minimal request and applies test defaults', () => {
    expect(runRequestSchema.parse({ code: CODE })).toEqual({ code: CODE });
    const r = runRequestSchema.parse({ code: CODE, tests: [{ expected: 'x' }] });
    expect(r.tests![0]).toEqual({ stdin: '', expected: 'x', mode: 'lenient' });
  });
  it('rejects empty or oversized code', () => {
    expect(runRequestSchema.safeParse({ code: '' }).success).toBe(false);
    expect(runRequestSchema.safeParse({ code: 'x'.repeat(RUN_LIMITS.codeMaxChars + 1) }).success).toBe(false);
  });
  it('rejects too many tests', () => {
    const tests = Array.from({ length: RUN_LIMITS.maxTests + 1 }, () => ({ expected: '' }));
    expect(runRequestSchema.safeParse({ code: CODE, tests }).success).toBe(false);
  });
  it('rejects tests together with stdin', () => {
    expect(runRequestSchema.safeParse({ code: CODE, tests: [{ expected: '' }], stdin: '1' }).success).toBe(false);
  });
  it('rejects unknown keys', () => {
    expect(runRequestSchema.safeParse({ code: CODE, flags: '-O2' }).success).toBe(false);
  });
  it('response round-trips', () => {
    const resp = { compile: { ok: true, diagnostics: [], durationMs: 800 },
      results: [{ passed: true, stdout: 'Hello', exitCode: 0, outcome: 'ok', durationMs: 12, stderr: '' }] };
    expect(runResponseSchema.parse(resp)).toEqual(resp);
  });
});

describe('run wire schema extensions', () => {
  it('takes the language of the program, C when it says none', () => {
    expect(runRequestSchema.parse({ code: CODE, language: 'cpp' }).language).toBe('cpp');
    expect(runRequestSchema.parse({ code: CODE }).language).toBeUndefined();
    expect(runRequestSchema.safeParse({ code: CODE, language: 'rust' }).success).toBe(false);
  });

  it('accepts optLevel O2 and trap, rejects O3, leaves it undefined when omitted', () => {
    expect(runRequestSchema.parse({ code: CODE, optLevel: 'O2' }).optLevel).toBe('O2');
    expect(runRequestSchema.parse({ code: CODE, optLevel: 'trap' }).optLevel).toBe('trap');
    expect(runRequestSchema.safeParse({ code: CODE, optLevel: 'O3' }).success).toBe(false);
    expect(runRequestSchema.parse({ code: CODE }).optLevel).toBeUndefined();
  });
  it('requires stderr on a test result', () => {
    const base = { passed: true, stdout: '', exitCode: 0, outcome: 'ok', durationMs: 1 };
    expect(testRunResultSchema.safeParse(base).success).toBe(false);
    expect(testRunResultSchema.safeParse({ ...base, stderr: '' }).success).toBe(true);
  });
});

describe('arguments and files', () => {
  const ok = (extra: object): boolean => runRequestSchema.safeParse({ code: CODE, ...extra }).success;
  const given = (extra: object): boolean => ok({ tests: [{ expected: '', ...extra }] });
  it('takes them for one run or for each test, not for both', () => {
    const args = ['3', '홍 길동'];
    expect(runRequestSchema.parse({ code: CODE, args })).toEqual({ code: CODE, args });
    const test = { args, files: { 'roster.txt': '가람\n' }, leaves: { 'out.txt': 'x' }, stdin: '', expected: '', mode: 'lenient' };
    expect(runRequestSchema.parse({ code: CODE, tests: [test] }).tests).toEqual([test]);
    expect(ok({ tests: [{ expected: '' }], args: ['3'] })).toBe(false);
  });
  it('refuses a file name with a folder, a capital letter or no extension', () => {
    for (const name of ['../a.txt', '/a.txt', 'a/b.txt', 'A.txt', 'roster', 'constructor', '__proto__', '.txt', '명부.txt']) {
      expect(given({ files: JSON.parse(`{${JSON.stringify(name)}:"x"}`) as object }), name).toBe(false);
    }
    expect(given({ files: { 'a-1_b.txt': '' } })).toBe(true);
  });
  it('caps their number and their length', () => {
    expect(ok({ args: [] })).toBe(true);
    expect(given({ args: [] })).toBe(false);
    expect(given({ files: {} })).toBe(false);
    expect(ok({ args: Array.from({ length: RUN_LIMITS.maxArgs + 1 }, () => 'a') })).toBe(false);
    expect(ok({ args: ['a'.repeat(RUN_LIMITS.argMaxChars + 1)] })).toBe(false);
    expect(ok({ args: ['a\0b'] })).toBe(false);
    expect(given({ files: { 'a.txt': 'x'.repeat(RUN_LIMITS.fileMaxChars + 1) } })).toBe(false);
    const files = Object.fromEntries(Array.from({ length: RUN_LIMITS.maxFiles + 1 }, (_, i) => [`f${i}.txt`, '']));
    expect(given({ files })).toBe(false);
  });
});

describe('run response caps', () => {
  const diag = { line: 1, column: 1, severity: 'warning', message: 'x' } as const;
  const response = (diagnostics: unknown[]) => ({ compile: { ok: true, diagnostics, durationMs: 1 }, results: [] });
  const result = { passed: true, stdout: '', stderr: '', exitCode: 0, outcome: 'ok', durationMs: 1 };

  it('allows at most 100 diagnostics', () => {
    expect(RUN_LIMITS.maxDiagnostics).toBe(100);
    expect(runResponseSchema.safeParse(response(Array(100).fill(diag))).success).toBe(true);
    expect(runResponseSchema.safeParse(response(Array(101).fill(diag))).success).toBe(false);
  });

  it('allows diagnostic messages and hints of at most 500 characters', () => {
    expect(RUN_LIMITS.diagnosticMaxChars).toBe(500);
    expect(diagnosticSchema.safeParse({ ...diag, message: 'x'.repeat(500) }).success).toBe(true);
    expect(diagnosticSchema.safeParse({ ...diag, message: 'x'.repeat(501) }).success).toBe(false);
    expect(diagnosticSchema.safeParse({ ...diag, hint: 'x'.repeat(501) }).success).toBe(false);
  });

  it('allows stdout and stderr of at most 65,536 characters', () => {
    expect(RUN_LIMITS.outputMaxChars).toBe(65_536);
    const max = 'x'.repeat(65_536);
    expect(testRunResultSchema.safeParse({ ...result, stdout: max, stderr: max }).success).toBe(true);
    expect(testRunResultSchema.safeParse({ ...result, stdout: `${max}x` }).success).toBe(false);
    expect(testRunResultSchema.safeParse({ ...result, stderr: `${max}x` }).success).toBe(false);
  });
});

describe('fixedClock', () => {
  it('returns the fixed instant', () => {
    expect(fixedClock('2026-12-06T09:00:00.000Z').now().toISOString()).toBe('2026-12-06T09:00:00.000Z');
  });
});
