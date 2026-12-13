import type { Diagnostic } from '@clg/core';
import type { Diagnostic as CmDiagnostic } from '@codemirror/lint';
import type { Text } from '@codemirror/state';

/**
 * No diagnostics, as one array: the editor re-marks the code whenever its `diagnostics` prop changes
 * identity, so a caller with none passes this rather than a new `[]` on every render.
 */
export const NO_DIAGNOSTICS: readonly Diagnostic[] = [];

/** Where a diagnostic is: "3행 4열", after the file's name in a program of several; empty when it has no place. */
export function placeLabel(d: Diagnostic): string {
  return [d.file, d.line > 0 ? `${d.line}행 ${d.column}열` : undefined].filter((part) => part !== undefined).join(' ');
}

const SEVERITY = {
  error: 'error',
  warning: 'warning',
  note: 'info',
} as const satisfies Record<Diagnostic['severity'], CmDiagnostic['severity']>;

/** How many UTF-8 bytes the code point starting at `text[i]` takes, and how many UTF-16 units. */
function codePointSize(text: string, i: number): { bytes: number; units: number } {
  const cp = text.codePointAt(i) ?? 0;
  if (cp < 0x80) return { bytes: 1, units: 1 };
  if (cp < 0x800) return { bytes: 2, units: 1 };
  if (cp < 0x10000) return { bytes: 3, units: 1 };
  return { bytes: 4, units: 2 };
}

/**
 * The UTF-16 offset in `text` of clang's 1-based column, which counts UTF-8 bytes (a Hangul syllable
 * is three). Capped at the line's length; a column inside a character lands on that character.
 */
function offsetOfColumn(text: string, column: number): number {
  let bytes = Math.max(0, column - 1);
  let i = 0;
  while (i < text.length && bytes > 0) {
    const size = codePointSize(text, i);
    bytes -= size.bytes;
    if (bytes >= 0) i += size.units;
  }
  return i;
}

/**
 * The runner's diagnostics as CodeMirror lint marks. Line 0 (a link error, a lost compiler) has no
 * place in the code and is left to the list. A line past the end goes on the last line; the mark
 * covers the one character at the column, or is empty at the end of a line. The Korean hint, when
 * there is one, comes before clang's message.
 */
export function toCmDiagnostics(doc: Text, diags: readonly Diagnostic[]): CmDiagnostic[] {
  return diags
    .filter((d) => d.line > 0)
    .map((d) => {
      const line = doc.line(Math.min(d.line, doc.lines));
      const from = line.from + offsetOfColumn(line.text, d.column);
      const to = from < line.to ? from + codePointSize(line.text, from - line.from).units : from;
      return {
        from,
        to,
        severity: SEVERITY[d.severity],
        message: d.hint === undefined ? d.message : `${d.hint}\n${d.message}`,
      };
    });
}
