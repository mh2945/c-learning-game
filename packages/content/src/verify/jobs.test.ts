import { describe, expect, it } from 'vitest';
import { RUN_LIMITS } from '@clg/core';
import type { Chapter, MissionId, TemplateId } from '@clg/core';
import type { ExpandedTemplate } from '../expand/expand.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { MissionSource } from '../source/schema.ts';
import { HEADROOM_MS, jobId, planJobs, unrunnableReason } from './jobs.ts';

const tid = (s: string): TemplateId => s as TemplateId;

function expandedFixture(): Record<TemplateId, Located<ExpandedTemplate>> {
  const mk = (id: string, type: ExpandedTemplate['type'], variants: ExpandedTemplate['variants']): Located<ExpandedTemplate> => ({
    file: `${id}.yaml`,
    value: { id: tid(id), type, concepts: [], variants },
  });
  return {
    [tid('c01-q-p')]: mk('c01-q-p', 'predict-output', [
      { type: 'predict-output', params: { a: 5 }, prompt: 'p', explain: 'e', code: 'int main(void){return 0;}' },
    ]),
    [tid('c01-q-f')]: mk('c01-q-f', 'fill-blank', [
      { type: 'fill-blank', params: { a: 5 }, prompt: 'p', explain: 'e', code: 'x = ____;', options: ['A', 'B$&', 'C'], answer: 0 },
    ]),
    [tid('c01-q-b')]: mk('c01-q-b', 'find-bug', [
      { type: 'find-bug', params: { a: 5 }, prompt: 'p', explain: 'e', code: 'bad', fixed: 'good' },
    ]),
    [tid('c01-q-m')]: mk('c01-q-m', 'mcq', [{ type: 'mcq', prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 0 }]),
  };
}

function contentFixture(): LoadedContent {
  const mission: MissionSource = {
    id: 'c01-m-a' as MissionId,
    concepts: [],
    title: 't',
    prompt: 'p',
    starter: 'starter',
    solution: 'solution',
    hints: ['h'],
    tests: [{ stdin: '1', expected: '1', visible: true, mode: 'lenient' }],
    rules: [],
  };
  const chapter = {
    id: 'c01',
    order: 1,
    title: 't',
    concepts: [],
    nodes: [
      { id: 'c01-lesson-a', title: 'l', requires: [], kind: 'lesson', body: 'text\n\n```c\nint x;\n```\n' },
    ],
  } as unknown as Chapter;
  return {
    books: [],
    chapters: [{ file: '01-x/chapter.yaml', draft: false, syntax: [], prologueFile: null, epilogueFile: null, chapter, lessonFiles: { 'c01-lesson-a': '01-x/lessons/a.md' } as never }],
    templates: {},
    missions: { [mission.id]: { file: 'm.yaml', value: mission } },
    bosses: {},
  };
}

describe('planJobs', () => {
  const jobs = planJobs(contentFixture(), expandedFixture());

  it('lists job ids in a deterministic order', () => {
    expect(jobs.map((j) => j.id)).toEqual([
      'c01-q-p#0/O0', 'c01-q-p#0/O2', 'c01-q-p#0/trap',
      'c01-q-f#0/answer/O0', 'c01-q-f#0/answer/O2', 'c01-q-f#0/answer/trap',
      'c01-q-f#0/option1/O0', 'c01-q-f#0/option2/O0',
      'c01-q-b#0/fixed/O0', 'c01-q-b#0/fixed/O2', 'c01-q-b#0/fixed/trap', 'c01-q-b#0/buggy/O0',
      'c01-m-a/solution/O0', 'c01-m-a/solution/O2', 'c01-m-a/solution/trap', 'c01-m-a/starter/O0',
      'c01-lesson-a/block0/O0', 'c01-lesson-a/block0/O2', 'c01-lesson-a/block0/trap',
    ]);
  });

  it('says that the programs of a C++ chapter are in C++, and adds nothing to those in C', () => {
    expect(jobs.filter((j) => 'language' in j.req)).toEqual([]);
    const rename = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll('c01', 'cpp01').replaceAll('```c\\n', '```cpp\\n')) as T;
    const cpp = planJobs(rename(contentFixture()), rename(expandedFixture()));
    expect(cpp.map((j) => j.id)).toEqual(jobs.map((j) => j.id.replace('c01', 'cpp01')));
    expect(cpp.map((j) => j.req)).toEqual(jobs.map((j) => ({ ...j.req, language: 'cpp' })));
  });

  it('substitutes the option literally into the blank', () => {
    const req = jobs.find((j) => j.id === 'c01-q-f#0/option1/O0')?.req;
    expect(req?.code).toBe('x = B$&;');
  });

  it('sends mission tests without visible, with optLevel', () => {
    const req = jobs.find((j) => j.id === 'c01-m-a/solution/O2')?.req;
    expect(req?.optLevel).toBe('O2');
    expect(req?.code).toBe('solution');
    expect(req?.tests?.[0]).toEqual({ stdin: '1', expected: '1', mode: 'lenient' });
    expect(req?.tests?.[0]).not.toHaveProperty('visible');
    expect(jobs.find((j) => j.id === 'c01-m-a/starter/O0')?.req.code).toBe('starter');
  });

  it('plans free runs with optLevel and no tests', () => {
    expect(jobs[0]?.req).toEqual({ code: 'int main(void){return 0;}', optLevel: 'O0' });
  });

  it('adds no stdin key to any request when no variant has stdin', () => {
    expect(jobs.filter((j) => 'stdin' in j.req).map((j) => j.id)).toEqual([]);
  });

  it('stdin reaches every run of a variant', () => {
    const expanded = expandedFixture();
    delete expanded[tid('c01-q-m')];
    for (const { value: t } of Object.values(expanded)) {
      t.variants = t.variants.map((v) => ({ ...v, stdin: '5\n' }) as ExpandedTemplate['variants'][number]);
    }
    const empty: LoadedContent = { books: [], chapters: [], templates: {}, missions: {}, bosses: {} };
    const planned = planJobs(empty, expanded);
    expect(planned.map((j) => j.id)).toEqual([
      'c01-q-p#0/O0', 'c01-q-p#0/O2', 'c01-q-p#0/trap',
      'c01-q-f#0/answer/O0', 'c01-q-f#0/answer/O2', 'c01-q-f#0/answer/trap',
      'c01-q-f#0/option1/O0', 'c01-q-f#0/option2/O0',
      'c01-q-b#0/fixed/O0', 'c01-q-b#0/fixed/O2', 'c01-q-b#0/fixed/trap', 'c01-q-b#0/buggy/O0',
    ]);
    for (const j of planned) expect(j.req.stdin, j.id).toBe('5\n');
    expect(planned[0]?.req).toEqual({ code: 'int main(void){return 0;}', stdin: '5\n', optLevel: 'O0' });
    expect(planned.find((j) => j.id === 'c01-q-f#0/option1/O0')?.req).toEqual({ code: 'x = B$&;', stdin: '5\n', optLevel: 'O0' });
  });

  it('plans an mcq variant only when it shows code', () => {
    expect(jobs.some((j) => j.id.startsWith('c01-q-m'))).toBe(false);
    const empty: LoadedContent = { books: [], chapters: [], templates: {}, missions: {}, bosses: {} };
    const expanded = expandedFixture();
    const t = expanded[tid('c01-q-m')]!;
    t.value.variants.push({ type: 'mcq', prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 0, code: 'shown', expect: 'output', stdin: '7\n' });
    expect(planJobs(empty, { [tid('c01-q-m')]: t })).toEqual([
      { id: 'c01-q-m#1/O0', req: { code: 'shown', stdin: '7\n', optLevel: 'O0' } },
      { id: 'c01-q-m#1/O2', req: { code: 'shown', stdin: '7\n', optLevel: 'O2' } },
      { id: 'c01-q-m#1/trap', req: { code: 'shown', stdin: '7\n', optLevel: 'trap' } },
    ]);
  });

  it('uses half the exec limit as headroom', () => {
    expect(HEADROOM_MS).toBe(1000);
  });

  it('plans no run for code the runner would reject (empty or over RUN_LIMITS.codeMaxChars)', () => {
    const content = contentFixture();
    const chapter = content.chapters[0]!.chapter;
    (chapter.nodes[0] as { body: string }).body = '```c\n```\n\n```c\nint x;\n```\n';
    const m = content.missions['c01-m-a' as MissionId]!;
    m.value = { ...m.value, starter: '' };
    const expanded = expandedFixture();
    const fill = expanded[tid('c01-q-f')]!.value.variants[0] as Extract<ExpandedTemplate['variants'][number], { type: 'fill-blank' }>;
    fill.options = ['A', 'x'.repeat(RUN_LIMITS.codeMaxChars), 'C'];
    const ids = planJobs(content, expanded).map((j) => j.id);
    expect(ids).not.toContain('c01-lesson-a/block0/O0');
    expect(ids).toContain('c01-lesson-a/block1/O0');
    expect(ids).not.toContain('c01-m-a/starter/O0');
    expect(ids).not.toContain('c01-q-f#0/option1/O0');
    expect(ids).toContain('c01-q-f#0/option2/O0');
  });
});

describe('jobId', () => {
  it.each([
    ['c01-q-p#0/O0', () => jobId.variant('c01-q-p', 0, 'code', 'O0')],
    ['c01-q-f#0/answer/O2', () => jobId.variant('c01-q-f', 0, 'answer', 'O2')],
    ['c01-q-f#0/option2/O0', () => jobId.variant('c01-q-f', 0, { option: 2 }, 'O0')],
    ['c01-q-b#3/fixed/O2', () => jobId.variant('c01-q-b', 3, 'fixed', 'O2')],
    ['c01-q-b#3/buggy/O0', () => jobId.variant('c01-q-b', 3, 'buggy', 'O0')],
    ['c01-m-a/starter/O0', () => jobId.mission('c01-m-a', 'starter', 'O0')],
    ['c01-lesson-a/block1/O2', () => jobId.lessonBlock('c01-lesson-a', 1, 'O2')],
  ])('builds %s', (expected, build) => {
    expect(build()).toBe(expected);
  });
});

describe('unrunnableReason', () => {
  it('names empty and oversized code and accepts the rest', () => {
    expect(unrunnableReason('')).toBe('코드가 비어 있습니다');
    expect(unrunnableReason('x'.repeat(RUN_LIMITS.codeMaxChars))).toBeUndefined();
    expect(unrunnableReason('x'.repeat(RUN_LIMITS.codeMaxChars + 1))).toBe(
      `코드가 ${RUN_LIMITS.codeMaxChars}자를 넘습니다(${RUN_LIMITS.codeMaxChars + 1}자)`,
    );
  });
});
