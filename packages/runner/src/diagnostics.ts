import { RUN_LIMITS, type Diagnostic } from '@clg/core';
import { hintFor } from './hints.ts';

const CLANG_LINE = /^main\.c:(\d+):(\d+): (fatal error|error|warning|note): (.*)$/;
const LD_LINE = /^wasm-ld: error: (?:.*?: )?(undefined symbol: .*)$/;
const { maxDiagnostics, diagnosticMaxChars } = RUN_LIMITS;

// Cuts to `max` UTF-16 units without ending on the first half of a surrogate pair.
function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const code = text.charCodeAt(max - 1);
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? max - 1 : max);
}

// The hint is chosen from the full message; the message itself is cut to RUN_LIMITS.diagnosticMaxChars.
export function diagnostic(line: number, column: number, severity: Diagnostic['severity'], message: string): Diagnostic {
  const hint = hintFor(message);
  const text = truncate(message, diagnosticMaxChars);
  return hint === undefined ? { line, column, severity, message: text } : { line, column, severity, message: text, hint };
}

function parseLine(raw: string): Diagnostic | null {
  const c = CLANG_LINE.exec(raw);
  if (c) {
    const severity = c[3] === 'warning' || c[3] === 'note' ? c[3] : 'error';
    return diagnostic(Number(c[1]), Number(c[2]), severity, c[4] ?? '');
  }
  const l = LD_LINE.exec(raw);
  return l ? diagnostic(0, 0, 'error', l[1] ?? '') : null;
}

// Keeps at most RUN_LIMITS.maxDiagnostics, in stderr order. A failed compile always includes an error:
// the first one past the cap (or a fallback from the first stderr line) takes the last place.
export function parseDiagnostics(stderr: string, compileOk: boolean): Diagnostic[] {
  const out: Diagnostic[] = [];
  const lines = stderr.split(/\r?\n/);
  let hasError = false;
  for (const raw of lines) {
    const d = parseLine(raw);
    if (d === null) continue;
    const isError = d.severity === 'error';
    if (out.length < maxDiagnostics) {
      out.push(d);
    } else if (!compileOk && !hasError && isError) {
      out[maxDiagnostics - 1] = d;
    } else {
      continue;
    }
    hasError ||= isError;
  }
  if (!compileOk && !hasError) {
    const first = lines.find((s) => s.trim() !== '');
    const fallback = diagnostic(0, 0, 'error', first?.trim() ?? '컴파일에 실패했습니다.');
    if (out.length < maxDiagnostics) out.push(fallback);
    else out[maxDiagnostics - 1] = fallback;
  }
  return out;
}
