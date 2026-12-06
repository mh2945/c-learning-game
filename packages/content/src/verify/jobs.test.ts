import { describe, expect, it } from 'vitest';
import type { Chapter, MissionId, TemplateId } from '@clg/core';
import type { ExpandedTemplate } from '../expand/expand.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { MissionSource } from '../source/schema.ts';
import { HEADROOM_MS, planJobs } from './jobs.ts';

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
    chapters: [{ file: '01-x/chapter.yaml', draft: false, chapter, lessonFiles: { 'c01-lesson-a': '01-x/lessons/a.md' } as never }],
    templates: {},
    missions: { [mission.id]: { file: 'm.yaml', value: mission } },
    bosses: {},
  };
}

describe('planJobs', () => {
  const jobs = planJobs(contentFixture(), expandedFixture());

  it('lists job ids in a deterministic order', () => {
    expect(jobs.map((j) => j.id)).toEqual([
      'c01-q-p#0/O0', 'c01-q-p#0/O2',
      'c01-q-f#0/answer/O0', 'c01-q-f#0/answer/O2', 'c01-q-f#0/option1/O0', 'c01-q-f#0/option2/O0',
      'c01-q-b#0/fixed/O0', 'c01-q-b#0/fixed/O2', 'c01-q-b#0/buggy/O0',
      'c01-m-a/solution/O0', 'c01-m-a/solution/O2', 'c01-m-a/starter/O0',
      'c01-lesson-a/block0/O0', 'c01-lesson-a/block0/O2',
    ]);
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

  it('plans nothing for mcq templates', () => {
    expect(jobs.some((j) => j.id.startsWith('c01-q-m'))).toBe(false);
  });

  it('uses half the exec limit as headroom', () => {
    expect(HEADROOM_MS).toBe(1000);
  });
});
