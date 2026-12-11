import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { isDirectiveLine } from './directive-line.ts';

// The regex `isDirectiveLine` replaced, kept here only as an oracle for the equivalence property.
const BLANK = `[ ${String.fromCharCode(9, 12, 11)}]`; // not a literal: eslint rejects control characters in a regex literal
const DIRECTIVE_LINE_ORACLE = new RegExp(`(?:^|\\*/)(?:${BLANK}|/\\*(?:[^*]|\\*(?!/))*\\*/)*(?:#|%:)`);

describe('isDirectiveLine', () => {
  it('scans a crafted directive line in linear time', () => {
    const { performance } = globalThis as unknown as { performance: { now(): number } };
    const cases: [string, boolean][] = [
      ['*/'.repeat(20000) + 'x', false],
      ['/**/'.repeat(20000) + 'x', false],
      ['/**/'.repeat(20000) + '#pragma clang diagnostic ignored "-Wall"', true],
    ];
    for (const [line, expected] of cases) {
      const start = performance.now();
      expect(isDirectiveLine(line)).toBe(expected);
      expect(performance.now() - start).toBeLessThan(50);
    }
  });
  it('accepts exactly the lines the old regex accepted', () => {
    const alphabet = fc.constantFrom(' ', '\t', '/', '*', '#', '%', ':', 'x', '<', '>');
    fc.assert(
      fc.property(fc.array(alphabet, { maxLength: 24 }).map((a) => a.join('')), (line) => {
        expect(isDirectiveLine(line)).toBe(DIRECTIVE_LINE_ORACLE.test(line));
      }),
      { numRuns: 20000 },
    );
  });
});
