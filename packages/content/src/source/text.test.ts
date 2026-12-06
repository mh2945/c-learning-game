import { describe, expect, it } from 'vitest';
import { normalizeNewlines, stripTrailingNewlines } from './text.ts';

describe('text', () => {
  it('normalizeNewlines removes BOM and unifies newlines', () => {
    expect(normalizeNewlines('\uFEFFa\r\nb\rc')).toBe('a\nb\nc');
  });
  it('stripTrailingNewlines strips only trailing newlines', () => {
    expect(stripTrailingNewlines('a\n\n')).toBe('a');
    expect(stripTrailingNewlines('a')).toBe('a');
    expect(stripTrailingNewlines('\n')).toBe('');
  });
});
