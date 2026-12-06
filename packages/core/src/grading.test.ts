import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { compareOutput, normalizeOutput, type CompareMode } from './grading.ts';

describe('compareOutput', () => {
  it('exact: CRLF and final newlines are ignored', () => {
    expect(compareOutput('a\r\nb\r\n', 'a\nb', 'exact')).toBe(true);
  });
  it('exact: trailing spaces matter', () => {
    expect(compareOutput('a \nb', 'a\nb', 'exact')).toBe(false);
  });
  it('lenient: trailing spaces/tabs and blank tail lines ignored', () => {
    expect(compareOutput('a  \nb\t\n\n\n', 'a\nb', 'lenient')).toBe(true);
  });
  it('lenient: leading spaces matter', () => {
    expect(compareOutput(' a\nb', 'a\nb', 'lenient')).toBe(false);
  });
  it('default mode is lenient', () => {
    expect(compareOutput('x \n', 'x')).toBe(true);
  });
  it('tokens: any whitespace run is one separator', () => {
    expect(compareOutput('1  2\n3', '1 2 3', 'tokens')).toBe(true);
    expect(compareOutput('12 3', '1 2 3', 'tokens')).toBe(false);
  });
  it('korean text with CRLF', () => {
    expect(compareOutput('안녕 \r\n', '안녕')).toBe(true);
  });
  it('empty outputs', () => {
    expect(compareOutput('', '', 'exact')).toBe(true);
    expect(compareOutput('\n', '', 'lenient')).toBe(true);
  });
  it('normalizeOutput is idempotent', () => {
    const modes: CompareMode[] = ['exact', 'lenient', 'tokens'];
    fc.assert(fc.property(fc.string(), fc.constantFrom(...modes), (s, m) =>
      normalizeOutput(normalizeOutput(s, m), m) === normalizeOutput(s, m)));
  });
});
