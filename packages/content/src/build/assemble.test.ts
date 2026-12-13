import { describe, expect, it } from 'vitest';
import { contentBundleSchema } from '@clg/core';
import type { Mission, QuizTemplate } from '@clg/core';
import type { Evaluation } from '../verify/evaluate.ts';
import type { LoadedContent } from '../source/load.ts';
import { assembleBundle, computeContentHash, withoutBooks } from './assemble.ts';

function fixture(explain = '해설', bugLine = 1): { content: LoadedContent; evaluation: Evaluation } {
  const template: QuizTemplate = {
    id: 'c01-q-a',
    type: 'find-bug',
    concepts: ['c01.a'],
    variants: [{ type: 'find-bug', prompt: '문제', explain, code: 'int x;\nx = 1;', bugLine, fixed: 'int x = 1;' }],
  };
  const mission: Mission = {
    id: 'c01-m-a',
    concepts: ['c01.a'],
    title: '미션',
    prompt: '풉니다',
    starter: '',
    hints: [],
    tests: [{ stdin: '', expected: '', visible: true, mode: 'lenient' }],
    rules: [],
  };
  const content: LoadedContent = {
    books: [{ file: 'c/book.yaml', draft: false, book: { id: 'c', order: 1, title: 'C언어 비급서', mark: 'C', small: null, great: null, assumes: [] } }],
    chapters: [
      {
        file: '01-a/chapter.yaml',
        draft: false,
        syntax: [],
        prologueFile: null,
        epilogueFile: null,
        lessonFiles: { 'c01-lesson-a': '01-a/lessons/a.md' },
        chapter: {
          id: 'c01',
          order: 1,
          title: '1장',
          concepts: [{ id: 'c01.a', name: 'A' }],
          nodes: [{ id: 'c01-lesson-a', kind: 'lesson', title: '레슨', requires: [], body: '본문' }],
        },
      },
    ],
    templates: {},
    missions: {},
    bosses: {
      'c01-boss': {
        file: '01-a/boss.yaml',
        value: {
          id: 'c01-boss',
          name: '보스',
          hp: 10,
          attack: 1,
          templateIds: ['c01-q-a'],
          finisherMissionId: 'c01-m-a',
          reward: { title: null, cosmetic: null, titleAliases: [] },
        },
      },
    },
  };
  return {
    content,
    evaluation: { templates: { 'c01-q-a': template }, missions: { 'c01-m-a': mission }, issues: [] },
  };
}

describe('assembleBundle', () => {
  it('builds a bundle that passes the core schema', () => {
    const { content, evaluation } = fixture();
    const { bundle, issues } = assembleBundle(content, evaluation);
    expect(issues).toEqual([]);
    expect(bundle).not.toBeNull();
    expect(contentBundleSchema.safeParse(bundle).success).toBe(true);
    expect(bundle?.formatVersion).toBe(1);
    expect(bundle?.books).toEqual([{ id: 'c', order: 1, title: 'C언어 비급서', mark: 'C', small: null, great: null, assumes: [] }]);
    expect(bundle?.chapters[0]?.nodes[0]).toMatchObject({ kind: 'lesson', body: '본문' });
  });

  it('keys every record by the item id', () => {
    const { content, evaluation } = fixture();
    const bundle = assembleBundle(content, evaluation).bundle!;
    for (const rec of [bundle.templates, bundle.missions, bundle.bosses]) {
      expect(Object.entries(rec).every(([k, v]) => k === v.id)).toBe(true);
    }
  });

  it('has no solution key on missions', () => {
    const { content, evaluation } = fixture();
    const bundle = assembleBundle(content, evaluation).bundle!;
    for (const m of Object.values(bundle.missions)) expect('solution' in m).toBe(false);
  });

  it('hashes deterministically and by content', () => {
    const a = assembleBundle(fixture().content, fixture().evaluation).bundle!;
    const b = assembleBundle(fixture().content, fixture().evaluation).bundle!;
    const c = assembleBundle(fixture('다른 해설').content, fixture('다른 해설').evaluation).bundle!;
    expect(a.contentHash).toBe(b.contentHash);
    expect(a.contentHash).not.toBe(c.contentHash);
    const { contentHash, ...body } = a;
    expect(computeContentHash(body)).toBe(contentHash);
    expect(contentHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('returns null and an error for a bugLine beyond the code', () => {
    const f = fixture('해설', 5);
    const { bundle, issues } = assembleBundle(f.content, f.evaluation);
    expect(bundle).toBeNull();
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((i) => i.level === 'error')).toBe(true);
    expect(issues.some((i) => i.where.includes('templates'))).toBe(true);
  });
});

describe('withoutBooks', () => {
  const one = assembleBundle(fixture().content, fixture().evaluation).bundle!;
  /** `one` with a copy of everything in it as a second book. */
  const cpp = JSON.parse(JSON.stringify(one).replaceAll('c01', 'cpp01').replaceAll('"id":"c"', '"id":"cpp"').replaceAll('"order":1,"title":"C언어', '"order":2,"title":"C언어')) as typeof one;
  const both = contentBundleSchema.parse({
    ...one,
    books: [...one.books, { ...cpp.books[0]!, id: 'cpp', order: 2 }],
    chapters: [...one.chapters, ...cpp.chapters],
    templates: { ...one.templates, ...cpp.templates },
    missions: { ...one.missions, ...cpp.missions },
    bosses: { ...one.bosses, ...cpp.bosses },
  });

  it('takes a book out with everything in it, and hashes what is left', () => {
    expect(withoutBooks(both, new Set(['cpp']))).toEqual(one);
    expect(withoutBooks(both, new Set())).toEqual({ ...both, contentHash: withoutBooks(both, new Set())!.contentHash });
  });

  it('leaves nothing to build when no book is left', () => {
    expect(withoutBooks(both, new Set(['c', 'cpp']))).toBeNull();
  });
});
