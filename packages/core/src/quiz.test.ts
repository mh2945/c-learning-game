import { describe, it, expect } from 'vitest';
import { createRng } from './rng.ts';
import { makeBundle } from './test-fixtures.ts';
import { pickVariant, buildQuizSet, recordSeen, gradeAnswer, scoreQuiz, makeItem, EMPTY_HISTORY } from './quiz.ts';

const b = makeBundle();
const pool = ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5', 'c01-q-t6'];

describe('pickVariant', () => {
  it('prefers unseen', () => {
    expect(pickVariant('c01-q-t1', 3, { seen: { 'c01-q-t1': [0, 1] }, last: {} }, createRng(1))).toBe(2);
  });
  it('when all seen, never repeats the last', () => {
    const h = { seen: { 'c01-q-t1': [0, 1, 2] }, last: { 'c01-q-t1': 2 } };
    for (let s = 0; s < 200; s++) expect(pickVariant('c01-q-t1', 3, h, createRng(s))).not.toBe(2);
  });
  it('single variant returns 0 even if it was last', () => {
    expect(pickVariant('c01-q-t6', 1, { seen: { 'c01-q-t6': [0] }, last: { 'c01-q-t6': 0 } }, createRng(1))).toBe(0);
  });
});

describe('buildQuizSet', () => {
  it('distinct templates, size min(setSize, pool), unknown ids skipped', () => {
    const set = buildQuizSet(pool, 5, b.templates, EMPTY_HISTORY, createRng(1));
    expect(new Set(set.map(i => i.templateId)).size).toBe(5);
    expect(buildQuizSet(pool.slice(0, 3), 5, b.templates, EMPTY_HISTORY, createRng(1))).toHaveLength(3);
    expect(buildQuizSet(['c01-q-ghost'], 5, b.templates, EMPTY_HISTORY, createRng(1))).toEqual([]);
  });
  it('retry gives a different variant for every repeated multi-variant template', () => {
    const first = buildQuizSet(pool, 5, b.templates, EMPTY_HISTORY, createRng(1));
    const h = recordSeen(EMPTY_HISTORY, first);
    const second = buildQuizSet(pool, 5, b.templates, h, createRng(2));
    for (const item of second) {
      const prev = first.find(f => f.templateId === item.templateId);
      if (prev && b.templates[item.templateId]!.variants.length > 1) expect(item.variantIndex).not.toBe(prev.variantIndex);
    }
  });
  it('optionOrder is a permutation for mcq, null otherwise', () => {
    const mcq = makeItem(b.templates['c01-q-t6']!, EMPTY_HISTORY, createRng(5));
    expect([...mcq.optionOrder!].sort()).toEqual([0, 1, 2]);
    expect(makeItem(b.templates['c01-q-t1']!, EMPTY_HISTORY, createRng(5)).optionOrder).toBeNull();
  });
  it('prefers less-seen templates and dedupes ids', () => {
    const h = { seen: { 'c01-q-t1': [0], 'c01-q-t2': [0] }, last: {} };
    const set = buildQuizSet([...pool, 'c01-q-t3'], 4, b.templates, h, createRng(3));
    const ids = set.map(i => i.templateId);
    expect(ids).toHaveLength(4);
    expect(ids).not.toContain('c01-q-t1');
    expect(ids).not.toContain('c01-q-t2');
  });
});

describe('recordSeen', () => {
  it('is immutable, appends once, sets last', () => {
    const items = [{ templateId: 'c01-q-t1', variantIndex: 2, optionOrder: null }];
    const h1 = recordSeen(EMPTY_HISTORY, items);
    expect(EMPTY_HISTORY).toEqual({ seen: {}, last: {} });
    expect(h1).toEqual({ seen: { 'c01-q-t1': [2] }, last: { 'c01-q-t1': 2 } });
    const h2 = recordSeen(h1, [{ ...items[0]!, variantIndex: 4 }, items[0]!]);
    expect(h2.seen['c01-q-t1']).toEqual([2, 4]);
    expect(h2.last['c01-q-t1']).toBe(2);
    expect(h1.seen['c01-q-t1']).toEqual([2]);
  });
});

describe('grading answers', () => {
  it('choice maps through optionOrder', () => {
    const v = b.templates['c01-q-t6']!.variants[0]!; // answer 0
    const item = { templateId: 'c01-q-t6', variantIndex: 0, optionOrder: [2, 0, 1] };
    expect(gradeAnswer(v, item, { kind: 'choice', index: 1 })).toBe(true);
    expect(gradeAnswer(v, item, { kind: 'choice', index: 0 })).toBe(false);
    expect(gradeAnswer(v, item, { kind: 'choice', index: 9 })).toBe(false);
  });
  it('predict-output is lenient', () => {
    const v = b.templates['c01-q-t1']!.variants[3]!; // expected "3"
    expect(gradeAnswer(v, { templateId: 'c01-q-t1', variantIndex: 3, optionOrder: null }, { kind: 'text', text: '3 \r\n' })).toBe(true);
  });
  it('mismatched answer kind is wrong', () => {
    const v = b.templates['c01-q-t1']!.variants[0]!;
    expect(gradeAnswer(v, { templateId: 'c01-q-t1', variantIndex: 0, optionOrder: null }, { kind: 'choice', index: 0 })).toBe(false);
  });
  it('80% pass rule', () => {
    expect(scoreQuiz([true, true, true, true, false])).toEqual({ correct: 4, total: 5, passed: true });
    expect(scoreQuiz([true, true, true, false]).passed).toBe(false);
    expect(scoreQuiz([]).passed).toBe(false);
  });
});
