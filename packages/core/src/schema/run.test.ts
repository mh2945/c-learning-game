import { describe, it, expect } from 'vitest';
import { runRequestSchema, runResponseSchema, testRunResultSchema, RUN_LIMITS } from './run.ts';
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
  it('accepts optLevel O2, rejects O3, leaves it undefined when omitted', () => {
    expect(runRequestSchema.parse({ code: CODE, optLevel: 'O2' }).optLevel).toBe('O2');
    expect(runRequestSchema.safeParse({ code: CODE, optLevel: 'O3' }).success).toBe(false);
    expect(runRequestSchema.parse({ code: CODE }).optLevel).toBeUndefined();
  });
  it('requires stderr on a test result', () => {
    const base = { passed: true, stdout: '', exitCode: 0, outcome: 'ok', durationMs: 1 };
    expect(testRunResultSchema.safeParse(base).success).toBe(false);
    expect(testRunResultSchema.safeParse({ ...base, stderr: '' }).success).toBe(true);
  });
});

describe('fixedClock', () => {
  it('returns the fixed instant', () => {
    expect(fixedClock('2026-12-06T09:00:00.000Z').now().toISOString()).toBe('2026-12-06T09:00:00.000Z');
  });
});
