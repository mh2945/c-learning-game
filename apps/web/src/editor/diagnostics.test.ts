import type { Diagnostic } from '@clg/core';
import { Text } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { placeLabel, toCmDiagnostics } from './diagnostics.ts';

const DOC = Text.of([
  '#include <stdio.h>',
  'int main(void) { printf("hi\\n") return 0; }',
  '  printf("이름: 씨앗\\n") x;',
  '}',
]);

const diag = (line: number, column: number, extra: Partial<Diagnostic> = {}): Diagnostic => ({
  line,
  column,
  severity: 'error',
  message: "expected ';' after expression",
  ...extra,
});

describe('toCmDiagnostics', () => {
  it('places a diagnostic at its line and column, one character wide', () => {
    const [d] = toCmDiagnostics(DOC, [diag(2, 27)]);
    const line2 = DOC.line(2);
    expect(d?.from).toBe(line2.from + 26);
    expect(d?.to).toBe(line2.from + 27);
    expect(d?.severity).toBe('error');
  });

  it('leaves out line 0 (shown in the list only)', () => {
    expect(toCmDiagnostics(DOC, [diag(0, 0), diag(1, 1)])).toHaveLength(1);
  });

  it('puts a line past the end on the last line', () => {
    const [d] = toCmDiagnostics(DOC, [diag(99, 1)]);
    expect(d?.from).toBe(DOC.line(DOC.lines).from);
  });

  it('makes a mark at the end of a line empty', () => {
    const line1 = DOC.line(1);
    const [atEnd, pastEnd] = toCmDiagnostics(DOC, [diag(1, line1.length + 1), diag(1, 200)]);
    expect(atEnd?.from).toBe(line1.to);
    expect(atEnd?.to).toBe(atEnd?.from);
    expect(pastEnd?.from).toBe(line1.to);
    expect(pastEnd?.to).toBe(line1.to);
  });

  it('puts the Korean hint before the compiler message', () => {
    const [withHint, without] = toCmDiagnostics(DOC, [
      diag(2, 1, { hint: '문장 끝에 세미콜론(;)이 빠졌습니다.' }),
      diag(2, 1),
    ]);
    expect(withHint?.message).toBe("문장 끝에 세미콜론(;)이 빠졌습니다.\nexpected ';' after expression");
    expect(without?.message).toBe("expected ';' after expression");
  });

  it('maps warning to warning and note to info', () => {
    const [w, n] = toCmDiagnostics(DOC, [diag(1, 1, { severity: 'warning' }), diag(1, 1, { severity: 'note' })]);
    expect(w?.severity).toBe('warning');
    expect(n?.severity).toBe('info');
  });

  // clang counts columns in UTF-8 bytes; a Hangul syllable is three bytes but one UTF-16 unit.
  it('reads the column as clang does, in UTF-8 bytes', () => {
    const line3 = DOC.line(3);
    const x = line3.text.indexOf(' x;') + 1;
    const bytesBefore = new TextEncoder().encode(line3.text.slice(0, x)).length;
    const [d] = toCmDiagnostics(DOC, [diag(3, bytesBefore + 1)]);
    expect(d?.from).toBe(line3.from + x);
    expect(DOC.sliceString(d?.from ?? 0, d?.to ?? 0)).toBe('x');
  });
});

describe('placeLabel', () => {
  const d = { column: 4, severity: 'error', message: 'x' } as const;
  it.each([
    [{ ...d, line: 3 }, '3행 4열'],
    [{ ...d, line: 3, file: 'gate.c' }, 'gate.c 3행 4열'],
    [{ ...d, line: 0, column: 0, file: 'main.c' }, 'main.c'],
    [{ ...d, line: 0, column: 0 }, ''],
  ])('says where %j is', (diagnostic, label) => {
    expect(placeLabel(diagnostic)).toBe(label);
  });
});
