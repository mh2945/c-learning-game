import { describe, expect, it } from 'vitest';
import {
  RESERVED_PARAMS,
  bossSourceSchema,
  chapterSourceSchema,
  missionSourceSchema,
  paramSpecSchema,
  prologueSourceSchema,
  templateSourceSchema,
} from './schema.ts';

const code = '#include <stdio.h>\nint main(void){printf("%d\n", {{a}});return 0;}';
const codeBase = {
  concepts: ['ch01.printf'],
  prompt: '출력은 무엇입니까?',
  explain: '설명입니다.',
  template: code,
  params: { a: { int: [1, 9] } },
  constraints: [],
  variants: 6,
};
const predict = { id: 'ch01-q-predict', type: 'predict-output', ...codeBase };
const fill = {
  id: 'ch01-q-fill',
  type: 'fill-blank',
  ...codeBase,
  template: 'int x = ____;',
  options: ['1', '2'],
  answer: 0,
};
const bug = { id: 'ch01-q-bug', type: 'find-bug', ...codeBase, fixed: 'int x = 1;' };
const mcq = {
  id: 'ch01-q-mcq',
  type: 'mcq',
  concepts: ['ch01.printf'],
  source: 'https://example.com/doc',
  variants: [
    { prompt: 'p1', explain: 'e1', options: ['a', 'b'], answer: 0 },
    { prompt: 'p2', explain: 'e2', options: ['a', 'b', 'c'], answer: 2, code: 'int x;', expect: 'runs' },
  ],
};
const mission = {
  id: 'ch01-m-hello',
  concepts: ['ch01.printf'],
  title: '인사',
  prompt: '출력하십시오.',
  starter: 'int main(void){}',
  solution: 'int main(void){return 0;}',
  hints: ['힌트'],
  tests: [{ expected: 'x', visible: true }],
  rules: [],
};
const boss = {
  id: 'ch01-boss',
  name: '보스',
  hp: 10,
  attack: 1,
  templateIds: ['ch01-q-predict'],
  finisherMissionId: 'ch01-m-hello',
  reward: { title: null, cosmetic: null },
};
const chapter = {
  id: 'ch01',
  order: 1,
  title: '1장',
  concepts: [{ id: 'ch01.printf', name: 'printf' }],
  nodes: [
    { id: 'ch01-intro', kind: 'lesson', title: '소개', requires: [], file: 'lessons/intro.md' },
    { id: 'ch01-quiz', kind: 'quiz', title: '퀴즈', requires: ['ch01-intro'], templateIds: ['ch01-q-mcq'], setSize: 4 },
  ],
};

const ok = (s: { safeParse: (v: unknown) => { success: boolean } }, v: unknown): boolean =>
  s.safeParse(v).success;

describe('templateSourceSchema', () => {
  it.each([predict, fill, bug, mcq])('accepts $type sample', (t) => {
    expect(ok(templateSourceSchema, t)).toBe(true);
  });
  it('rejects variants outside 6..12', () => {
    expect(ok(templateSourceSchema, { ...predict, variants: 5 })).toBe(false);
    expect(ok(templateSourceSchema, { ...predict, variants: 13 })).toBe(false);
  });
  it('rejects unknown keys', () => {
    expect(ok(templateSourceSchema, { ...predict, contraints: [] })).toBe(false);
  });
  it('requires exactly one blank in fill-blank', () => {
    expect(ok(templateSourceSchema, { ...fill, template: 'int x = 1;' })).toBe(false);
    expect(ok(templateSourceSchema, { ...fill, template: '____ ____' })).toBe(false);
  });
  it('rejects fill-blank answer out of range', () => {
    expect(ok(templateSourceSchema, { ...fill, answer: 2 })).toBe(false);
  });
  it('validates mcq source and variant count', () => {
    const { source: _s, ...noSource } = mcq;
    expect(ok(templateSourceSchema, noSource)).toBe(false);
    expect(ok(templateSourceSchema, { ...mcq, source: 'http://example.com' })).toBe(false);
    expect(ok(templateSourceSchema, { ...mcq, variants: [mcq.variants[0]] })).toBe(false);
  });
  it('rejects mcq answer out of range', () => {
    expect(ok(templateSourceSchema, { ...mcq, variants: [mcq.variants[0], { ...mcq.variants[1], answer: 3 }] })).toBe(
      false,
    );
  });
  it('asks an mcq variant with code what the code does, and only then', () => {
    const withCode = (extra: object) => ({ ...mcq, variants: [mcq.variants[0], { prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 0, ...extra }] });
    for (const expected of ['output', 'runs', 'compile-error', 'undefined']) {
      expect(ok(templateSourceSchema, withCode({ code: 'int x;', expect: expected })), expected).toBe(true);
    }
    expect(ok(templateSourceSchema, withCode({ code: 'int x;', expect: 'output', stdin: '1\n', warns: true }))).toBe(true);
    expect(ok(templateSourceSchema, withCode({ code: 'int x;' }))).toBe(false);
    expect(ok(templateSourceSchema, withCode({ code: 'int x;', expect: 'prints' }))).toBe(false);
    expect(ok(templateSourceSchema, withCode({ expect: 'runs' }))).toBe(false);
    expect(ok(templateSourceSchema, withCode({ stdin: '1\n' }))).toBe(false);
    expect(ok(templateSourceSchema, withCode({ warns: true }))).toBe(false);
    // Code that must not compile, or whose behaviour is undefined, has no clean run to warn about.
    expect(ok(templateSourceSchema, withCode({ code: 'int x;', expect: 'undefined', warns: true }))).toBe(false);
  });
  it('rejects reserved param name', () => {
    expect(ok(templateSourceSchema, { ...predict, params: { output: { int: [1, 2] } } })).toBe(false);
  });
  it('rejects the reserved param name input', () => {
    expect(RESERVED_PARAMS).toEqual(['output', 'input']);
    expect(ok(templateSourceSchema, { ...predict, params: { input: { int: [1, 2] } } })).toBe(false);
  });
  it('accepts stdin on code templates', () => {
    expect(ok(templateSourceSchema, { ...predict, stdin: '{{a}}\n' })).toBe(true);
    expect(ok(templateSourceSchema, { ...fill, stdin: '{{a}}\n' })).toBe(true);
    expect(ok(templateSourceSchema, { ...bug, stdin: '{{a}}\n' })).toBe(true);
  });
  it('rejects stdin on mcq', () => {
    expect(ok(templateSourceSchema, { ...mcq, stdin: '1\n' })).toBe(false);
  });
});

describe('paramSpecSchema', () => {
  it('rejects min > max and short pick', () => {
    expect(ok(paramSpecSchema, { int: [5, 1] })).toBe(false);
    expect(ok(paramSpecSchema, { pick: ['a'] })).toBe(false);
    expect(ok(paramSpecSchema, { pick: ['a', 3] })).toBe(true);
  });
});

describe('missionSourceSchema', () => {
  it('accepts the sample and applies test defaults', () => {
    const r = missionSourceSchema.parse(mission);
    expect(r.tests[0]).toEqual({ stdin: '', expected: 'x', visible: true, mode: 'lenient' });
  });
  it('rejects numeric expected', () => {
    expect(ok(missionSourceSchema, { ...mission, tests: [{ expected: 10, visible: true }] })).toBe(false);
  });
  it('rejects bad hint counts', () => {
    expect(ok(missionSourceSchema, { ...mission, hints: [] })).toBe(false);
    expect(ok(missionSourceSchema, { ...mission, hints: ['a', 'b', 'c', 'd'] })).toBe(false);
  });
  it('makes a mission without input say its rules, even that it has none', () => {
    const { rules: _rules, ...silent } = mission;
    const r = missionSourceSchema.safeParse(silent);
    expect(r.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([
      ['rules', '입력이 없는 미션은 기대 출력을 그대로 찍어도 통과합니다. rules에 지킬 조건을 적으십시오(정해진 글을 찍는 것이 공부라면 rules: [])'],
    ]);
    const withInput = { ...silent, tests: [{ stdin: '1\n', expected: 'x', visible: true }, { expected: 'y' }] };
    expect(missionSourceSchema.parse(withInput).rules).toEqual([]);
    for (const given of [{ args: ['3'] }, { files: { 'a.txt': '1\n' } }]) {
      const parsed = missionSourceSchema.parse({ ...silent, tests: [{ ...given, expected: 'x', visible: true }] });
      expect(parsed.rules).toEqual([]);
      expect(parsed.tests[0]).toEqual({ ...given, stdin: '', expected: 'x', visible: true, mode: 'lenient' });
    }
  });
  it('requires a visible test', () => {
    expect(ok(missionSourceSchema, { ...mission, tests: [{ expected: 'x' }] })).toBe(false);
  });
  it.each([
    ['starter', '', '시작 코드가 비어 있습니다'],
    ['starter', '\n\n', '시작 코드가 비어 있습니다'],
    ['solution', '', '모범답안이 비어 있습니다'],
    ['solution', '  \n', '모범답안이 비어 있습니다'],
  ])('rejects an empty %s (%j) with a Korean message', (field, value, message) => {
    const r = missionSourceSchema.safeParse({ ...mission, [field]: value });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([[field, message]]);
  });
});

describe('bossSourceSchema', () => {
  it('accepts the sample and rejects unknown keys', () => {
    expect(ok(bossSourceSchema, boss)).toBe(true);
    expect(ok(bossSourceSchema, { ...boss, hpp: 1 })).toBe(false);
  });
});

describe('chapterSourceSchema', () => {
  it('accepts the sample and defaults draft to false', () => {
    expect(chapterSourceSchema.parse(chapter).draft).toBe(false);
  });
  it('rejects lesson body', () => {
    const nodes = [{ ...chapter.nodes[0], body: 'x' }, chapter.nodes[1]];
    expect(ok(chapterSourceSchema, { ...chapter, nodes })).toBe(false);
  });
  it('rejects a bad lesson file path', () => {
    const nodes = [{ ...chapter.nodes[0], file: 'lessons/A.md' }, chapter.nodes[1]];
    expect(ok(chapterSourceSchema, { ...chapter, nodes })).toBe(false);
  });
});

describe('prologueSourceSchema', () => {
  const good = {
    chapter: 'c01',
    title: '서막',
    scenes: [
      { for: 'shared', text: '공통 장면입니다' },
      { for: 'mudang', speaker: '노인', text: '문파 장면입니다' },
    ],
    history: [{ year: 1972, fact: '사실입니다', source: 'https://example.com/a' }],
  };

  it('accepts a good prologue', () => {
    expect(prologueSourceSchema.safeParse(good).success).toBe(true);
  });

  it('rejects an unknown key', () => {
    expect(prologueSourceSchema.safeParse({ ...good, extra: 1 }).success).toBe(false);
  });

  it('rejects an unknown faction', () => {
    const scenes = [{ for: 'jeongpa', text: '장면입니다' }];
    expect(prologueSourceSchema.safeParse({ ...good, scenes }).success).toBe(false);
  });

  it('rejects an http source', () => {
    const history = [{ year: 1972, fact: '사실입니다', source: 'http://example.com/a' }];
    expect(prologueSourceSchema.safeParse({ ...good, history }).success).toBe(false);
  });
});
