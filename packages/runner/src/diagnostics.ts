import type { Diagnostic } from '@clg/core';
import { hintFor } from './hints.ts';

const CLANG_LINE = /^main\.c:(\d+):(\d+): (fatal error|error|warning|note): (.*)$/;
const LD_LINE = /^wasm-ld: error: (?:.*?: )?(undefined symbol: .*)$/;

function make(line: number, column: number, severity: Diagnostic['severity'], message: string): Diagnostic {
  const hint = hintFor(message);
  return hint === undefined ? { line, column, severity, message } : { line, column, severity, message, hint };
}

export function parseDiagnostics(stderr: string, compileOk: boolean): Diagnostic[] {
  const out: Diagnostic[] = [];
  const lines = stderr.split(/\r?\n/);
  for (const raw of lines) {
    const c = CLANG_LINE.exec(raw);
    if (c) {
      const severity = c[3] === 'warning' || c[3] === 'note' ? c[3] : 'error';
      out.push(make(Number(c[1]), Number(c[2]), severity, c[4] ?? ''));
      continue;
    }
    const l = LD_LINE.exec(raw);
    if (l) out.push(make(0, 0, 'error', l[1] ?? ''));
  }
  if (!compileOk && !out.some((d) => d.severity === 'error')) {
    const first = lines.find((s) => s.trim() !== '');
    out.push(make(0, 0, 'error', first?.trim() ?? '컴파일에 실패했습니다.'));
  }
  return out;
}
