import { RUN_LIMITS, type Diagnostic } from '@clg/core';
import { hintFor } from './hints.ts';

const CLANG_LINE = /^(?:\.\/)?([a-z][a-z0-9_]*\.[ch]):(\d+):(\d+): (fatal error|error|warning|note): (.*)$/;
const LD_LINE = /^wasm-ld: error: (?:(.*?): )?(undefined symbol: .*)$/;
/** What the linker says of two files at once; the lines after it name their object files. */
const LD_PAIR = /^wasm-ld: (error|warning): (duplicate symbol|function signature mismatch): (.+)$/;
const LD_PLACE = /^>>> defined (?:as .* )?in (\S+)$/;
/** clang compiles gate.c into a file such as /tmp/gate-62bf3f.o. */
const OBJECT_FILE = /(?:^|\/)([a-z][a-z0-9_]*)-[0-9a-f]+\.o$/;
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

const sourceOf = (object: string | undefined): string | undefined => {
  const name = OBJECT_FILE.exec(object ?? '')?.[1];
  return name === undefined ? undefined : `${name}.c`;
};

/** With the file it is about, when there are several and it is known. */
const inFile = (file: string | undefined, several: boolean, d: Diagnostic): Diagnostic => (several && file !== undefined ? { file, ...d } : d);

/** The linker's message at `lines[at]` with the files it names after it, for a symbol of the program's own. */
function parsePair(lines: readonly string[], at: number): Diagnostic | null {
  const [, severity, what, symbol = ''] = LD_PAIR.exec(lines[at] ?? '') ?? [];
  if (what === undefined || symbol.startsWith('__')) return null;
  const files: string[] = [];
  for (let i = at + 1; i < lines.length; i++) {
    const place = LD_PLACE.exec(lines[i] ?? '');
    if (place === null) break;
    const file = sourceOf(place[1]);
    if (file !== undefined) files.push(file);
  }
  const where = files.length === 0 ? '' : ` (${files.join(', ')})`;
  return diagnostic(0, 0, severity === 'warning' ? 'warning' : 'error', `${what}: ${symbol}${where}`);
}

function parseLine(lines: readonly string[], at: number, several: boolean): Diagnostic | null {
  const raw = lines[at] ?? '';
  const c = CLANG_LINE.exec(raw);
  if (c) {
    if (!several && c[1] !== 'main.c') return null;
    const severity = c[4] === 'warning' || c[4] === 'note' ? c[4] : 'error';
    return inFile(c[1], several, diagnostic(Number(c[2]), Number(c[3]), severity, c[5] ?? ''));
  }
  const l = LD_LINE.exec(raw);
  if (l) return inFile(sourceOf(l[1]), several, diagnostic(0, 0, 'error', l[2] ?? ''));
  return several ? parsePair(lines, at) : null;
}

// `several`: the program has several files, so each diagnostic names its own.
// Keeps at most RUN_LIMITS.maxDiagnostics, in stderr order. A failed compile always includes an error:
// the first one past the cap (or a fallback from the first stderr line) takes the last place.
export function parseDiagnostics(stderr: string, compileOk: boolean, several = false): Diagnostic[] {
  const out: Diagnostic[] = [];
  const seen = new Set<string>();
  const lines = stderr.split(/\r?\n/);
  let hasError = false;
  for (let at = 0; at < lines.length; at++) {
    const d = parseLine(lines, at, several);
    if (d === null) continue;
    if (several) {
      // A header is compiled once for each file that includes it.
      const key = JSON.stringify(d);
      if (seen.has(key)) continue;
      seen.add(key);
    }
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
