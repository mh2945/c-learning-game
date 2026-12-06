import type { RunResponse } from './schema/run.ts';

export function judgeMission(resp: RunResponse, testCount: number): { passed: boolean; clean: boolean } {
  const passed =
    testCount > 0 &&
    resp.compile.ok &&
    resp.results.length === testCount &&
    resp.results.every((r) => r.passed === true);
  const clean = passed && !resp.compile.diagnostics.some((d) => d.severity === 'warning');
  return { passed, clean };
}
