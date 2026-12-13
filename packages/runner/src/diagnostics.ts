import { MAIN_FILE, RUN_LIMITS, type Diagnostic, type Language, type SourceFile } from '@clg/core';
import type { Place } from './cpp-hints.ts';
import { hintFor } from './hints.ts';

const CLANG_LINE = /^(?:\.\/)?([a-z][a-z0-9_]*\.[ch](?:pp)?):(\d+):(\d+): (fatal error|error|warning|note): (.*)$/;
/** An error inside a header of the C++ library, where a template did not take what it was given. */
const LIBRARY_ERROR = /^\/\S+:\d+:\d+: (?:fatal )?error: (.*)$/;
const INCLUDED_FROM = /^In file included from (?:\.\/)?([a-z][a-z0-9_]*\.[ch](?:pp)?):(\d+):$/;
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
export function diagnostic(line: number, column: number, severity: Diagnostic['severity'], message: string, at?: () => Place | undefined): Diagnostic {
  const hint = hintFor(message, at);
  const text = truncate(message, diagnosticMaxChars);
  return hint === undefined ? { line, column, severity, message: text } : { line, column, severity, message: text, hint };
}

interface Program {
  language: Language;
  /** It has several files, so each diagnostic names its own. */
  several: boolean;
  /** Its files. A hint can then depend on what is written where the compiler points. */
  sources: readonly Pick<SourceFile, 'name' | 'text'>[];
}

/** How much of the source a hint looks at before and after its place: one line can be the whole program. */
const LOOK = { lines: 3, before: 200, after: 40 } as const;

/** A place in a C++ file. clang counts its columns in bytes. */
function placeIn({ language, sources }: Program, file: string, line: number, column: number): Place | undefined {
  if (language !== 'cpp') return undefined;
  const source = sources.find(({ name }) => name === file)?.text ?? '';
  const lines = source.split(/\r\n?|\n/);
  const bytes = new TextEncoder().encode(lines[line - 1]);
  const at = column - 1;
  if (at < 0 || at >= bytes.length) return undefined;
  const part = (from: number, to: number): string => new TextDecoder().decode(bytes.subarray(from, to));
  const above = lines.slice(Math.max(0, line - 1 - LOOK.lines), line - 1).map((text) => text.slice(-LOOK.before));
  const before = [...above, part(Math.max(0, at - LOOK.before), at)].join(' ');
  return { statement: `${before.slice(before.search(/[^;{}]*$/))}\n${part(at, at + LOOK.after)}`, source };
}

const sourceOf = (object: string | undefined, language: Language): string | undefined => {
  const name = OBJECT_FILE.exec(object ?? '')?.[1];
  return name === undefined ? undefined : `${name}.${language}`;
};

/** With the file it is about, when there are several and it is known. */
const inFile = (file: string | undefined, several: boolean, d: Diagnostic): Diagnostic => (several && file !== undefined ? { file, ...d } : d);

/** The linker's message at `lines[at]` with the files it names after it, for a symbol of the program's own. */
function parsePair(lines: readonly string[], at: number, language: Language): Diagnostic | null {
  const [, severity, what, symbol = ''] = LD_PAIR.exec(lines[at] ?? '') ?? [];
  if (what === undefined || symbol.startsWith('__')) return null;
  const files: string[] = [];
  for (let i = at + 1; i < lines.length; i++) {
    const place = LD_PLACE.exec(lines[i] ?? '');
    if (place === null) break;
    const file = sourceOf(place[1], language);
    if (file !== undefined) files.push(file);
  }
  const where = files.length === 0 ? '' : ` (${files.join(', ')})`;
  return diagnostic(0, 0, severity === 'warning' ? 'warning' : 'error', `${what}: ${symbol}${where}`);
}

interface Origin {
  file: string;
  line: number;
  /** 0 when all that is known is the line that includes the header. */
  column: number;
}

/** The place in the program's own code that led to the library's error at `lines[at]`. */
function ledTo(lines: readonly string[], at: number): Origin | null {
  for (let i = at + 1; i < lines.length; i++) {
    const raw = lines[i] ?? '';
    const [, file, line, column, severity] = CLANG_LINE.exec(raw) ?? [];
    if (file !== undefined) return severity === 'note' ? { file, line: Number(line), column: Number(column) } : null;
    if (LIBRARY_ERROR.test(raw)) break;
  }
  // Nothing there asked for a template: the header does not stand by itself where it is included.
  for (let i = at - 1; i >= 0 && /^In file included from /.test(lines[i] ?? ''); i--) {
    const [, file, line] = INCLUDED_FROM.exec(lines[i] ?? '') ?? [];
    if (file !== undefined) return { file, line: Number(line), column: 0 };
  }
  return null;
}

function parseLine(lines: readonly string[], at: number, program: Program): Diagnostic | null {
  const { language, several } = program;
  const raw = lines[at] ?? '';
  const c = CLANG_LINE.exec(raw);
  if (c) {
    if (!several && c[1] !== MAIN_FILE[language]) return null;
    const severity = c[4] === 'warning' || c[4] === 'note' ? c[4] : 'error';
    const [file = '', line, column] = [c[1], Number(c[2]), Number(c[3])];
    return inFile(file, several, diagnostic(line, column, severity, c[5] ?? '', () => placeIn(program, file, line, column)));
  }
  const l = LD_LINE.exec(raw);
  if (l) return inFile(sourceOf(l[1], language), several, diagnostic(0, 0, 'error', l[2] ?? ''));
  return several ? parsePair(lines, at, language) : null;
}

// Keeps at most RUN_LIMITS.maxDiagnostics, in stderr order. A failed compile always includes an error:
// the first one past the cap (or a fallback from the first stderr line) takes the last place.
export function parseDiagnostics(stderr: string, compileOk: boolean, program: Partial<Program> = {}): Diagnostic[] {
  const { language = 'c', several = false, sources = [] } = program;
  const out: Diagnostic[] = [];
  const seen = new Set<string>();
  const lines = stderr.split(/\r?\n/);
  let hasError = false;
  /** One mistake with a template can be told many times over, from ever deeper in the library: the first is enough. */
  const told = new Set<string>();
  const inLibrary = (at: number, message: string): Diagnostic | null => {
    const from = ledTo(lines, at);
    if (from === null || (from.column === 0 && hasError)) return null;
    const place = `${from.file}:${from.line}:${from.column}`;
    if (told.has(place)) return null;
    told.add(place);
    return inFile(from.file, several, diagnostic(from.line, from.column, 'error', message));
  };
  for (let at = 0; at < lines.length; at++) {
    const message = LIBRARY_ERROR.exec(lines[at] ?? '')?.[1];
    const d = message === undefined ? parseLine(lines, at, { language, several, sources }) : inLibrary(at, message);
    if (d === null) continue;
    if (several || language === 'cpp') {
      // A header is compiled once for each file that includes it, a template for each thing it is asked for.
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
