import type { QuizItem, QuizTemplate, QuizVariant } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { makeTestBundle } from '../test/fixture-bundle.ts';
import { BUG_GUTTER_COLUMNS, codeColumns, displayOptions, showWhitespace, variantOf } from './variant.ts';

function template(id: string): QuizTemplate {
  const found = makeTestBundle().templates[id];
  if (found === undefined) throw new Error(`the fixture has no template ${id}`);
  return found;
}

const item = (templateId: string, variantIndex: number, optionOrder: number[] | null): QuizItem => ({
  templateId,
  variantIndex,
  optionOrder,
});

describe('variantOf', () => {
  it("picks the item's variant", () => {
    const mcq = template('c01-q-mcq');
    expect(variantOf(mcq, item('c01-q-mcq', 1, [0, 1, 2]))).toBe(mcq.variants[1]);
  });

  it('falls back to the first variant when the template has no such variant', () => {
    const mcq = template('c01-q-mcq');
    expect(variantOf(mcq, item('c01-q-mcq', 7, [0, 1, 2]))).toBe(mcq.variants[0]);
    expect(variantOf(mcq, item('c01-q-mcq', -1, [0, 1, 2]))).toBe(mcq.variants[0]);
  });
});

describe('displayOptions', () => {
  it("lists the options in the item's order with their original indexes", () => {
    const shuffled = item('c01-q-mcq', 0, [2, 0, 1]);
    const shown = displayOptions(variantOf(template('c01-q-mcq'), shuffled), shuffled);
    expect(shown.map((o) => o.label)).toEqual(['%c', '%d', '%s']);
    expect(shown.map((o) => o.originalIndex)).toEqual([2, 0, 1]);
  });

  it('lists fill-blank options too', () => {
    const fill = template('c01-q-fill');
    const order = item('c01-q-fill', 1, [1, 0]);
    expect(displayOptions(variantOf(fill, order), order)).toEqual([
      { label: '%x', originalIndex: 1 },
      { label: '%d', originalIndex: 0 },
    ]);
  });

  it('lists nothing for questions without options', () => {
    for (const id of ['c01-q-predict', 'c01-q-bug']) {
      const plain = item(id, 0, null);
      expect(displayOptions(variantOf(template(id), plain), plain), id).toEqual([]);
    }
  });
});

describe('showWhitespace', () => {
  it('marks spaces, tabs and line ends', () => {
    expect(showWhitespace('a b\t\n')).toBe('a·b→↵');
  });

  it('leaves other text alone', () => {
    expect(showWhitespace('printf("%d", 40);')).toBe('printf("%d",·40);');
    expect(showWhitespace('')).toBe('');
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
