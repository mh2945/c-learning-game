import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { compareOutput, normalizeOutput, wrongFiles, type CompareMode } from './grading.ts';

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

describe('wrongFiles', () => {
  const left = [
    { name: 'a.txt', size: 3, text: 'a \n' },
    { name: 'b.bin', size: 1, hex: '00' },
  ];
  it('names the files that are missing, differ or are no text, in the order asked for', () => {
    expect(wrongFiles({ 'a.txt': 'a' }, left)).toEqual([]);
    expect(wrongFiles({ 'a.txt': 'a' }, left, 'exact')).toEqual(['a.txt']);
    expect(wrongFiles({ 'c.txt': '', 'b.bin': '\0', 'a.txt': 'A' }, left)).toEqual(['c.txt', 'b.bin', 'a.txt']);
  });
  it('asks for nothing without files to look for', () => {
    expect(wrongFiles(undefined, left)).toEqual([]);
    expect(wrongFiles({ 'a.txt': 'a' }, undefined)).toEqual(['a.txt']);
  });
});
