import { describe, it, expect } from 'vitest';
import { judgeMission } from './mission.ts';
import type { Diagnostic, RunResponse, TestRunResult } from './schema/run.ts';

function result(passed: boolean | null): TestRunResult {
  return { passed, stdout: '', stderr: '', exitCode: 0, outcome: 'ok', durationMs: 1 };
}

function resp(results: (boolean | null)[], diagnostics: Diagnostic[] = [], compileOk = true): RunResponse {
  return { compile: { ok: compileOk, diagnostics, durationMs: 1 }, results: results.map(result) };
}

const diag = (severity: Diagnostic['severity']): Diagnostic => ({ line: 1, column: 1, severity, message: 'm' });

describe('judgeMission', () => {
  it('passes cleanly when all tests pass without warnings', () => {
    expect(judgeMission(resp([true, true, true]), 3)).toEqual({ passed: true, clean: true });
  });
  it('is not clean with a warning', () => {
    expect(judgeMission(resp([true, true, true], [diag('warning')]), 3)).toEqual({ passed: true, clean: false });
  });
  it('stays clean with only notes', () => {
    expect(judgeMission(resp([true], [diag('note')]), 1)).toEqual({ passed: true, clean: true });
  });
  it('fails when a test fails', () => {
    expect(judgeMission(resp([true, false, true]), 3)).toEqual({ passed: false, clean: false });
  });
  it('fails when a test result is null', () => {
    expect(judgeMission(resp([true, null, true]), 3).passed).toBe(false);
  });
  it('fails when compile failed', () => {
    expect(judgeMission(resp([true], [], false), 1).passed).toBe(false);
  });
  it('does not pass a mission without tests', () => {
    expect(judgeMission(resp([]), 0).passed).toBe(false);
  });
  it('fails when fewer results than tests', () => {
    expect(judgeMission(resp([true, true]), 3).passed).toBe(false);
  });
});
