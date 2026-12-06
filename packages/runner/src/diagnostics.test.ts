import { describe, expect, it } from 'vitest';
import { hintFor } from './hints.ts';
import { parseDiagnostics } from './diagnostics.ts';

describe('parseDiagnostics', () => {
  it('parses an error and drops snippet, caret and summary lines', () => {
    const stderr =
      "main.c:2:27: error: expected ';' after expression\n    2 |   printf(\"hi\")\n      |   ^\n1 error generated.\n";
    const out = parseDiagnostics(stderr, false);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ line: 2, column: 27, severity: 'error' });
    expect(out[0]?.hint).toBeTruthy();
  });

  it('keeps order and severity of warnings and notes', () => {
    const stderr = [
      'main.c:3:7: warning: unused variable \'x\' [-Wunused-variable]',
      '    3 |   int x = 1;',
      '      |       ^',
      'main.c:1:1: note: declared here',
      'main.c:5:3: fatal error: \'foo.h\' file not found',
      '1 warning generated.',
    ].join('\n');
    const out = parseDiagnostics(stderr, true);
    expect(out.map((d) => d.severity)).toEqual(['warning', 'note', 'error']);
    expect(out.map((d) => d.line)).toEqual([3, 1, 5]);
    expect(out[0]?.message).toBe("unused variable 'x' [-Wunused-variable]");
    expect(out[0]?.hint).toBeTruthy();
  });

  it('parses a wasm-ld undefined symbol as a line 0 error', () => {
    const stderr =
      'wasm-ld: error: /tmp/main-1a.o: undefined symbol: system\nclang: error: linker command failed\n';
    const out = parseDiagnostics(stderr, false);
    expect(out[0]).toMatchObject({ line: 0, column: 0, severity: 'error', message: 'undefined symbol: system' });
    expect(out[0]?.hint).toBeTruthy();
  });

  it('creates a fallback error when compile failed without parsed errors', () => {
    const out = parseDiagnostics('', false);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ line: 0, severity: 'error', message: '컴파일에 실패했습니다.' });
  });

  it('uses the first non-empty stderr line for the fallback', () => {
    const out = parseDiagnostics('\nsomething odd\nmore\n', false);
    expect(out[0]?.message).toBe('something odd');
  });

  it('adds no fallback when compile succeeded', () => {
    expect(parseDiagnostics('', true)).toEqual([]);
  });

  it('omits the hint property for unknown messages', () => {
    const out = parseDiagnostics('main.c:1:1: error: some brand new problem\n', false);
    expect(out[0]).toBeDefined();
    expect('hint' in (out[0] as object)).toBe(false);
  });
});

describe('hintFor', () => {
  it('distinguishes missing main from other undefined symbols', () => {
    const a = hintFor('undefined symbol: main');
    const b = hintFor('undefined symbol: system');
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it('returns undefined for unknown messages', () => {
    expect(hintFor('zzz nothing')).toBeUndefined();
  });
});
