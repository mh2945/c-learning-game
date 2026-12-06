import { describe, it, expect } from 'vitest';
import { contentBundleSchema, quizTemplateSchema, missionSchema, findMissingRefs } from './content.ts';
import { chapterIdSchema, conceptIdSchema } from './ids.ts';
import { makeBundle } from '../test-fixtures.ts';

describe('content schema', () => {
  it('fixture bundle parses', () => {
    expect(contentBundleSchema.safeParse(makeBundle()).success).toBe(true);
  });
  it('rejects malformed ids', () => {
    expect(chapterIdSchema.safeParse('C01').success).toBe(false);
    expect(chapterIdSchema.safeParse('c1').success).toBe(false);
    expect(chapterIdSchema.safeParse('cpp01').success).toBe(true);
    expect(conceptIdSchema.safeParse('c03.int-div').success).toBe(true);
  });
  it('mcq template without source is rejected', () => {
    const t = { ...makeBundle().templates['c01-q-t6']! };
    delete t.source;
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('fill-blank code must contain exactly one ____', () => {
    const t = { id: 'c01-q-fb', type: 'fill-blank', concepts: ['c01.printf'],
      variants: [{ type: 'fill-blank', prompt: 'p', explain: 'e', code: 'int x;', options: ['a', 'b'], answer: 0 }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('find-bug bugLine must be within code lines', () => {
    const t = { id: 'c01-q-fbug', type: 'find-bug', concepts: ['c01.printf'],
      variants: [{ type: 'find-bug', prompt: 'p', explain: 'e', code: 'a\nb', bugLine: 3, fixed: 'a\nc' }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('find-bug bugLine ignores trailing newlines in the code', () => {
    const t = (bugLine: number) => ({ id: 'c01-q-fbug', type: 'find-bug', concepts: ['c01.printf'],
      variants: [{ type: 'find-bug', prompt: 'p', explain: 'e', code: 'a\nb\n', bugLine, fixed: 'a\nc\n' }] });
    expect(quizTemplateSchema.safeParse(t(3)).success).toBe(false);
    expect(quizTemplateSchema.safeParse(t(2)).success).toBe(true);
  });
  it('record keys must equal the inner id', () => {
    const b = makeBundle();
    b.templates['c01-q-t1'] = { ...b.templates['c01-q-t1']!, id: 'c01-q-t9' };
    const r = contentBundleSchema.safeParse(b);
    expect(r.success).toBe(false);
    expect(r.error?.issues).toEqual([
      expect.objectContaining({ path: ['templates', 'c01-q-t1', 'id'], message: '키와 id가 다릅니다: c01-q-t1 ≠ c01-q-t9' }),
    ]);
    const all = makeBundle();
    all.templates['c01-q-t1'] = { ...all.templates['c01-q-t1']!, id: 'c01-q-t9' };
    all.missions['c01-m-hello'] = { ...all.missions['c01-m-hello']!, id: 'c01-m-bye' };
    all.bosses['c01-boss'] = { ...all.bosses['c01-boss']!, id: 'c02-boss' };
    const paths = contentBundleSchema.safeParse(all).error?.issues.map((i) => i.path);
    expect(paths).toEqual([
      ['templates', 'c01-q-t1', 'id'],
      ['missions', 'c01-m-hello', 'id'],
      ['bosses', 'c01-boss', 'id'],
    ]);
  });
  it('variant type must match template type', () => {
    const t = { ...makeBundle().templates['c01-q-t1']!, type: 'mcq', source: 'https://x.example' };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('mission needs at least one visible test; test defaults applied', () => {
    const m = makeBundle().missions['c01-m-hello']!;
    expect(missionSchema.safeParse({ ...m, tests: [{ expected: 'x', visible: false }] }).success).toBe(false);
    const parsed = missionSchema.parse({ ...m, tests: [{ expected: 'x', visible: true }] });
    expect(parsed.tests[0]).toEqual({ stdin: '', expected: 'x', visible: true, mode: 'lenient' });
  });
  it('findMissingRefs reports dangling references', () => {
    const b = makeBundle();
    expect(findMissingRefs(b)).toEqual([]);
    const quiz = b.chapters[0]!.nodes.find(n => n.kind === 'quiz')!;
    if (quiz.kind === 'quiz') quiz.templateIds.push('c01-q-ghost');
    delete b.missions['c01-m-hello'];
    const errs = findMissingRefs(b);
    expect(errs).toContain('c01-quiz-1 -> c01-q-ghost');
    expect(errs).toContain('c01-mission-1 -> c01-m-hello');
    expect(errs).toContain('c01-boss -> c01-m-hello');
  });
});
