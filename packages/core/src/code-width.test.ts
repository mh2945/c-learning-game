import { describe, expect, it } from 'vitest';
import { BUG_GUTTER_COLUMNS, codeColumns, widestLine } from './code-width.ts';
import type { QuizVariant } from './schema/content.ts';

describe('widestLine', () => {
  it('counts columns of the code face: two for Hangul and the ellipsis, one for the rest', () => {
    expect(widestLine('int a;\nint total = 10;\n}')).toBe(15);
    expect(widestLine('"합계"')).toBe(6);
    expect(widestLine('// …')).toBe(5);
    expect(widestLine('')).toBe(0);
  });
});

describe('codeColumns', () => {
  const predict = (code: string): QuizVariant => ({ type: 'predict-output', prompt: '', explain: '', code, expected: '' });

  it('is the widest line of the code', () => {
    expect(codeColumns(predict('int a;\nint total = 10;\n}'))).toBe('int total = 10;'.length);
  });

  it('counts a Hangul syllable and an ellipsis as two columns, as the code face draws them', () => {
    expect(codeColumns(predict('printf("합계");'))).toBe('printf("");'.length + 4);
    expect(codeColumns(predict('// …'))).toBe('// '.length + 2);
  });

  it('adds the line numbers of a find-the-bug question', () => {
    const bug: QuizVariant = { type: 'find-bug', prompt: '', explain: '', code: 'int a', bugLine: 1, fixed: 'int a;' };
    expect(codeColumns(bug)).toBe('int a'.length + BUG_GUTTER_COLUMNS);
  });

  it('is 0 for a question without code', () => {
    expect(codeColumns({ type: 'mcq', prompt: '', explain: '', options: ['a', 'b'], answer: 0 })).toBe(0);
  });
});
