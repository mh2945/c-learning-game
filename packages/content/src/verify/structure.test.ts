import { describe, expect, it } from 'vitest';
import type { ChapterId, ContentBundle, MapNode, Prologue, PrologueScene, QuizTemplate } from '@clg/core';
import { CHAPTER_MINIMUMS, PROLOGUE_LIMITS, checkStructure } from './structure.ts';

const TYPES = ['mcq', 'predict-output', 'fill-blank', 'find-bug'] as const;

function variant(type: QuizTemplate['type']): QuizTemplate['variants'][number] {
  switch (type) {
    case 'mcq':
      return { type, prompt: '문제', explain: '해설', options: ['가', '나'], answer: 0 };
    case 'predict-output':
      return { type, prompt: '문제', explain: '해설', code: 'int main(void){return 0;}', expected: '' };
    case 'fill-blank':
      return { type, prompt: '문제', explain: '해설', code: 'int x = ____;', options: ['1', '2'], answer: 0 };
    case 'find-bug':
      return { type, prompt: '문제', explain: '해설', code: 'int x;\nx = 1;', bugLine: 1, fixed: 'int x = 1;' };
  }
}

function template(i: number): QuizTemplate {
  const type = TYPES[i % 4] as QuizTemplate['type'];
  return {
    id: `c01-q-t${i}`,
    type,
    concepts: [i % 2 === 0 ? 'c01.a' : 'c01.b'],
    ...(type === 'mcq' ? { source: 'https://example.com/a' } : {}),
    variants: [variant(type)],
  };
}

const ids = (from: number, to: number): string[] => Array.from({ length: to - from }, (_, i) => `c01-q-t${from + i}`);

const FACTIONS = ['mudang', 'sorim', 'magyo'] as const;
const scene = (f: PrologueScene['for'], text = '장면입니다'): PrologueScene => ({ for: f, text });
const shared = (n: number): PrologueScene[] => Array.from({ length: n }, () => scene('shared'));
const history = (n: number): Prologue['history'] =>
  Array.from({ length: n }, (_, i) => ({ year: 1970 + i, fact: '사실입니다', source: 'https://example.com/a' }));
const goodScenes = (): PrologueScene[] => [
  ...FACTIONS.map((f) => scene(f)),
  ...shared(3),
  ...FACTIONS.map((f) => scene(f)),
];
const validPrologue = (): Prologue => ({ title: '서막', scenes: goodScenes(), history: history(2) });

function validBundle(): ContentBundle {
  const templates: ContentBundle['templates'] = {};
  for (let i = 0; i < 16; i++) templates[`c01-q-t${i}`] = template(i);
  const mission = (id: string): ContentBundle['missions'][string] => ({
    id,
    concepts: ['c01.a'],
    title: '미션',
    prompt: '풉니다',
    starter: '',
    hints: ['힌트'],
    tests: [{ stdin: '', expected: '', visible: true, mode: 'lenient' }],
    rules: [],
  });
  const nodes: MapNode[] = [
    { id: 'c01-lesson-a', kind: 'lesson', title: '레슨', requires: [], body: '본문입니다' },
    { id: 'c01-lesson-b', kind: 'lesson', title: '레슨', requires: ['c01-lesson-a'], body: '본문입니다' },
    { id: 'c01-quiz-a', kind: 'quiz', title: '퀴즈', requires: ['c01-lesson-b'], templateIds: ids(0, 8), setSize: 4 },
    { id: 'c01-quiz-b', kind: 'quiz', title: '퀴즈', requires: ['c01-quiz-a'], templateIds: ids(8, 16), setSize: 4 },
    { id: 'c01-mission-a', kind: 'mission', title: '미션', requires: ['c01-lesson-b'], missionId: 'c01-m-a' },
    { id: 'c01-mission-b', kind: 'mission', title: '미션', requires: ['c01-mission-a'], missionId: 'c01-m-b' },
    { id: 'c01-boss', kind: 'boss', title: '보스', requires: ['c01-quiz-b', 'c01-mission-b'], bossId: 'c01-boss' },
  ];
  return {
    formatVersion: 1,
    contentHash: 'x',
    books: [{ id: 'c', order: 1, title: 'C언어 비급서', mark: 'C', small: null, great: null, assumes: [] }],
    chapters: [
      {
        id: 'c01',
        order: 1,
        title: '1장',
        concepts: [
          { id: 'c01.a', name: 'A' },
          { id: 'c01.b', name: 'B' },
        ],
        nodes,
        prologue: validPrologue(),
      },
    ],
    templates,
    missions: { 'c01-m-a': mission('c01-m-a'), 'c01-m-b': mission('c01-m-b'), 'c01-m-fin': mission('c01-m-fin') },
    bosses: {
      'c01-boss': {
        id: 'c01-boss',
        name: '보스',
        hp: 10,
        attack: 1,
        templateIds: ids(0, 4),
        finisherMissionId: 'c01-m-fin',
        reward: { title: null, cosmetic: null, titleAliases: [] },
      },
    },
  };
}

function nodeOf(b: ContentBundle, id: string): MapNode {
  const n = b.chapters.flatMap((c) => c.nodes).find((x) => x.id === id);
  if (n === undefined) throw new Error(id);
  return n;
}

/** validBundle()의 c01 장(개념, 템플릿, 미션, 보스, 노드)을 ID의 c01을 바꿔 복제해 더한다. */
function addChapterCopy(b: ContentBundle, id: 'c02' | 'c03' | 'cpp01', order: number): void {
  const rename = <T>(x: T): T => JSON.parse(JSON.stringify(x).replaceAll('c01', id)) as T;
  const c01 = b.chapters.find((c) => c.id === 'c01');
  if (c01 === undefined) throw new Error('c01');
  b.chapters.push({ ...rename(c01), order, title: `${order}장` });
  const own = <T>(rec: Record<string, T>): Record<string, T> =>
    rename(Object.fromEntries(Object.entries(rec).filter(([k]) => k.startsWith('c01'))));
  Object.assign(b.templates, own(b.templates));
  Object.assign(b.missions, own(b.missions));
  Object.assign(b.bosses, own(b.bosses));
}

/** c01 뒤에 c02를 둔다. c02의 시작 레슨은 c01의 보스 노드를 요구한다(D2). */
function twoChapterBundle(): ContentBundle {
  const b = validBundle();
  addChapterCopy(b, 'c02', 2);
  nodeOf(b, 'c02-lesson-a').requires = ['c01-boss'];
  return b;
}
const none = new Set<ChapterId>();
const errors = (b: ContentBundle, drafts: ReadonlySet<ChapterId> = none) =>
  checkStructure(b, drafts).filter((i) => i.level === 'error');
const has = (list: { message: string }[], phrase: string) => list.some((i) => i.message.includes(phrase));

describe('CHAPTER_MINIMUMS', () => {
  it('has the §8.2 values', () => {
    expect(CHAPTER_MINIMUMS).toEqual({
      lessonsMin: 2,
      lessonsMax: 3,
      quizNodesMin: 2,
      poolMin: 8,
      missionNodesMin: 2,
      bossNodes: 1,
      reviewItemsPerConcept: 3,
      lessonProseMax: 2000,
    });
  });
});

describe('checkStructure', () => {
  it('accepts a minimal valid chapter', () => {
    expect(checkStructure(validBundle(), none)).toEqual([]);
  });

  it('reports a cycle', () => {
    const b = validBundle();
    nodeOf(b, 'c01-lesson-a').requires = ['c01-quiz-b'];
    const e = errors(b);
    expect(has(e, '해금 그래프에 순환이 있습니다')).toBe(true);
    expect(e.some((i) => i.message.includes('→'))).toBe(true);
    expect(
      e.some((i) => i.where === 'c01-lesson-a requires' && i.message.startsWith('해금 그래프에 순환이 있습니다: c01-lesson-a → ')),
    ).toBe(true);
    expect(has(e, '도달할 수 없는 노드입니다')).toBe(true);
  });

  it('reports a missing template reference', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-quiz-a');
    if (n.kind === 'quiz') n.templateIds.push('c01-q-zzz');
    expect(has(errors(b), '없는 ID를 참조합니다: c01-quiz-a -> c01-q-zzz')).toBe(true);
  });

  it('reports duplicate nodes and missing requirements', () => {
    const b = validBundle();
    nodeOf(b, 'c01-lesson-b').requires = ['c01-lesson-a', 'c01-nothing'];
    b.chapters[0]?.nodes.push({ id: 'c01-lesson-a', kind: 'lesson', title: '레슨', requires: [], body: '본문' });
    const e = errors(b);
    expect(has(e, '노드 ID가 중복됩니다')).toBe(true);
    expect(
      e.some((i) => i.where === 'c01-lesson-b requires' && i.message === '해금 조건의 노드가 없습니다: c01-nothing'),
    ).toBe(true);
    expect(e.some((i) => i.where === 'c01-lesson-a' && i.message === '노드 ID가 중복됩니다')).toBe(true);
  });

  it('reports an unreachable node at its requires field', () => {
    const b = validBundle();
    nodeOf(b, 'c01-mission-a').requires = ['c01-nothing'];
    const e = errors(b);
    expect(e.filter((i) => i.message === '도달할 수 없는 노드입니다').map((i) => i.where)).toEqual([
      'c01-mission-a requires',
      'c01-mission-b requires',
      'c01-boss requires',
    ]);
  });

  it('reports a node the boss does not require', () => {
    const b = validBundle();
    nodeOf(b, 'c01-boss').requires = ['c01-quiz-b'];
    const e = errors(b);
    expect(has(e, '보스 전에 끝내야 하는 노드로 연결되지 않았습니다')).toBe(true);
    expect(
      e.some((i) => i.where === 'c01-mission-b requires' && i.message === '보스 전에 끝내야 하는 노드로 연결되지 않았습니다'),
    ).toBe(true);
  });

  it('rejects a first-chapter node that requires another chapter', () => {
    const b = validBundle();
    nodeOf(b, 'c01-boss').requires = ['c01-quiz-b', 'c02-lesson-a'];
    b.chapters.push({
      id: 'c02',
      order: 2,
      title: '2장',
      concepts: [],
      nodes: [{ id: 'c02-lesson-a', kind: 'lesson', title: '레슨', requires: ['c01-mission-b'], body: '본문' }],
    });
    expect(errors(b, new Set<ChapterId>(['c02'])).filter((i) => i.where === 'c01-boss requires')).toEqual([
      {
        level: 'error',
        where: 'c01-boss requires',
        message: '다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: c02-lesson-a',
      },
    ]);
  });

  it('accepts a chapter that starts from the previous chapter boss', () => {
    const b = twoChapterBundle();
    expect(checkStructure(b, new Set<ChapterId>(['c02']))).toEqual([]);
    expect(checkStructure(b, none)).toEqual([]);
  });

  it("requires the previous chapter's boss", () => {
    const b = twoChapterBundle();
    nodeOf(b, 'c02-lesson-a').requires = [];
    expect(errors(b, new Set<ChapterId>(['c02']))).toEqual([
      { level: 'error', where: 'c02-lesson-a requires', message: '앞 장의 보스 노드(c01-boss)를 해금 조건에 넣어야 합니다' },
    ]);
    expect(errors(b, new Set<ChapterId>(['c02']))[0]?.message).toContain('c01-boss');
  });

  it('rejects cross-chapter requires', () => {
    const b = twoChapterBundle();
    nodeOf(b, 'c02-quiz-a').requires = ['c02-lesson-b', 'c01-quiz-a'];
    expect(errors(b)).toEqual([
      {
        level: 'error',
        where: 'c02-quiz-a requires',
        message: '다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: c01-quiz-a',
      },
    ]);

    const back = twoChapterBundle();
    nodeOf(back, 'c01-quiz-b').requires = ['c01-quiz-a', 'c02-lesson-b'];
    const e = errors(back);
    expect(has(e, '다른 장의 노드')).toBe(true);
    expect(
      e.some(
        (i) => i.where === 'c01-quiz-b requires' && i.message === '다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: c02-lesson-b',
      ),
    ).toBe(true);
  });

  it('accepts only the boss of the chapter just before', () => {
    const b = twoChapterBundle();
    addChapterCopy(b, 'c03', 3);
    nodeOf(b, 'c03-lesson-a').requires = ['c01-boss'];
    expect(errors(b)).toEqual([
      {
        level: 'error',
        where: 'c03-lesson-a requires',
        message: '다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: c01-boss',
      },
      { level: 'error', where: 'c03-lesson-a requires', message: '앞 장의 보스 노드(c02-boss)를 해금 조건에 넣어야 합니다' },
    ]);
    nodeOf(b, 'c03-lesson-a').requires = ['c02-boss'];
    expect(errors(b)).toEqual([]);
  });

  it('opens a second book without the first, and lets no node cross between them', () => {
    const b = twoChapterBundle();
    b.books.push({ id: 'cpp', order: 2, title: 'C++ 비급서', mark: 'C++', small: null, great: null, assumes: [] });
    addChapterCopy(b, 'cpp01', 1);
    expect(errors(b)).toEqual([]);

    nodeOf(b, 'cpp01-lesson-a').requires = ['c02-boss'];
    expect(errors(b)).toEqual([
      { level: 'error', where: 'cpp01-lesson-a requires', message: '다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: c02-boss' },
    ]);
  });

  it('asks nothing of a start node when the previous chapter has no boss node', () => {
    const b = twoChapterBundle();
    b.chapters[0]!.nodes = b.chapters[0]!.nodes.filter((n) => n.kind !== 'boss');
    nodeOf(b, 'c02-lesson-a').requires = [];
    expect(errors(b, new Set<ChapterId>(['c01']))).toEqual([]);
  });

  it('leaves requires ids that name no node to the missing-node rule', () => {
    const b = twoChapterBundle();
    nodeOf(b, 'c02-lesson-b').requires = ['c02-lesson-a', 'c01-nothing'];
    nodeOf(b, 'c02-quiz-a').requires = ['c02-nothing'];
    const e = errors(b);
    expect(has(e, '다른 장의 노드')).toBe(false);
    expect(has(e, '앞 장의 보스 노드')).toBe(false);
    expect(e.filter((i) => i.message.startsWith('해금 조건의 노드가 없습니다')).map((i) => i.where)).toEqual([
      'c02-lesson-b requires',
      'c02-quiz-a requires',
    ]);
  });

  it('reports fewer than 2 quiz nodes', () => {
    const b = validBundle();
    b.chapters[0]!.nodes = b.chapters[0]!.nodes.filter((n) => n.id !== 'c01-quiz-b');
    nodeOf(b, 'c01-boss').requires = ['c01-quiz-a', 'c01-mission-b'];
    expect(errors(b).filter((i) => i.message.startsWith('§8.2'))).toEqual([
      { level: 'error', where: 'c01', message: '§8.2 최소 구성: 퀴즈 노드는 2개 이상이어야 합니다 (1개)' },
    ]);
  });

  it('reports fewer than 2 mission nodes', () => {
    const b = validBundle();
    b.chapters[0]!.nodes = b.chapters[0]!.nodes.filter((n) => n.id !== 'c01-mission-b');
    nodeOf(b, 'c01-boss').requires = ['c01-quiz-b', 'c01-mission-a'];
    expect(errors(b).filter((i) => i.message.startsWith('§8.2'))).toEqual([
      { level: 'error', where: 'c01', message: '§8.2 최소 구성: 미션 노드는 2개 이상이어야 합니다 (1개)' },
    ]);
  });

  it('reports a boss node count other than 1', () => {
    const none0 = validBundle();
    none0.chapters[0]!.nodes = none0.chapters[0]!.nodes.filter((n) => n.kind !== 'boss');
    expect(errors(none0).filter((i) => i.message.startsWith('§8.2'))).toEqual([
      { level: 'error', where: 'c01', message: '§8.2 최소 구성: 보스 노드는 정확히 1개여야 합니다 (0개)' },
    ]);
    const two = validBundle();
    two.chapters[0]!.nodes.push({
      id: 'c01-boss-2',
      kind: 'boss',
      title: '보스',
      requires: ['c01-quiz-b', 'c01-mission-b'],
      bossId: 'c01-boss',
    });
    expect(
      errors(two).some((i) => i.where === 'c01' && i.message === '§8.2 최소 구성: 보스 노드는 정확히 1개여야 합니다 (2개)'),
    ).toBe(true);
  });

  it('counts unique templates, not raw length, against the pool minimum', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-quiz-a');
    if (n.kind === 'quiz') n.templateIds = [...ids(0, 4), ...ids(0, 4)];
    expect(n.kind === 'quiz' && n.templateIds.length).toBe(8);
    expect(
      errors(b).some(
        (i) => i.where === 'c01-quiz-a templateIds' && i.message === '§8.2 최소 구성: 퀴즈 노드의 템플릿은 8개 이상이어야 합니다 (4개)',
      ),
    ).toBe(true);
  });

  it('reports too few review items for a concept', () => {
    const b = validBundle();
    for (let i = 1; i < 16; i += 2) {
      const t = b.templates[`c01-q-t${i}`];
      if (t !== undefined && i > 3) t.concepts = ['c01.a'];
    }
    expect(has(errors(b), '복습 문항이 부족합니다: c01.b (2개, 최소 3개)')).toBe(true);
  });

  it('warns about orphan templates and missions', () => {
    const b = validBundle();
    b.templates['c01-q-orphan'] = template(100);
    b.templates['c01-q-orphan'].id = 'c01-q-orphan';
    b.missions['c01-m-orphan'] = { ...structuredClone(b.missions['c01-m-a']!), id: 'c01-m-orphan' };
    const out = checkStructure(b, none);
    expect(out.filter((i) => i.level === 'error')).toEqual([]);
    expect(out.filter((i) => i.level === 'warning').map((i) => i.where).sort()).toEqual(['c01-m-orphan', 'c01-q-orphan']);
  });

  it('reports a finisher mission used by a mission node', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-mission-b');
    if (n.kind === 'mission') n.missionId = 'c01-m-fin';
    expect(has(errors(b), '필살기 미션은 보스 전용이어야 합니다')).toBe(true);
  });

  it('reports boss templates outside the chapter pool', () => {
    const b = validBundle();
    b.templates['c01-q-extra'] = { ...template(0), id: 'c01-q-extra' };
    b.bosses['c01-boss']?.templateIds.push('c01-q-extra');
    const e = errors(b);
    expect(e.some((i) => i.where === 'c01-boss templateIds')).toBe(true);
  });

  it('reports setSize larger than the unique templates', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-quiz-a');
    if (n.kind === 'quiz') {
      n.templateIds = ids(0, 4);
      n.setSize = 5;
    }
    const e = errors(b);
    expect(e.some((i) => i.where === 'c01-quiz-a templateIds' && !i.message.startsWith('§8.2'))).toBe(true);
  });

  it('reports raw HTML in a lesson body', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-lesson-a');
    if (n.kind === 'lesson') n.body = '<b>x</b>';
    const e = errors(b);
    expect(e.some((i) => i.where === 'c01-lesson-a body' && i.message.includes('1행: HTML을 쓸 수 없습니다'))).toBe(true);
  });

  it('reports raw HTML in an explain, a mission prompt and hints', () => {
    const b = validBundle();
    const t = b.templates['c01-q-t1'];
    if (t !== undefined && t.variants[0] !== undefined) t.variants[0].explain = '줄<br>바꿈';
    const m = b.missions['c01-m-a'];
    if (m !== undefined) {
      m.prompt = '<i>p</i>';
      m.hints = ['ok', '<u>h</u>'];
    }
    const wheres = errors(b).map((i) => i.where);
    expect(wheres).toContain('c01-q-t1 variants.0.explain');
    expect(wheres).toContain('c01-m-a prompt');
    expect(wheres).toContain('c01-m-a hints.1');
  });

  it('reports a table, which the game cannot draw', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-lesson-a');
    if (n.kind === 'lesson') n.body = '| 코드 | 뜻 |\n|---|---|\n| `a` | 값 |';
    const e = errors(b);
    expect(e.some((i) => i.where === 'c01-lesson-a body' && i.message.includes('2행: 표를 쓸 수 없습니다'))).toBe(true);
  });

  it('reports a bold mark that does not become bold', () => {
    const b = validBundle();
    const n = nodeOf(b, 'c01-lesson-a');
    if (n.kind === 'lesson') n.body = '값은 **`int`**에 담습니다.';
    const e = errors(b);
    expect(e.some((i) => i.where === 'c01-lesson-a body' && i.message.includes('1행: `**`가 글자로 보입니다'))).toBe(true);
  });

  it('enforces §8.2 minimums', () => {
    const lessonOne = validBundle();
    lessonOne.chapters[0]!.nodes = lessonOne.chapters[0]!.nodes.filter((n) => n.id !== 'c01-lesson-b');
    nodeOf(lessonOne, 'c01-quiz-a').requires = ['c01-lesson-a'];
    nodeOf(lessonOne, 'c01-mission-a').requires = ['c01-lesson-a'];
    expect(has(errors(lessonOne), '§8.2 최소 구성: ')).toBe(true);
    expect(errors(lessonOne).every((i) => i.message.startsWith('§8.2 최소 구성: '))).toBe(true);

    const noFindBug = validBundle();
    for (let i = 3; i < 8; i += 4) noFindBug.templates[`c01-q-t${i}`] = { ...template(1), id: `c01-q-t${i}` };
    expect(
      errors(noFindBug).filter((i) => i.where === 'c01-quiz-a templateIds' && i.message.startsWith('§8.2')),
    ).toEqual([
      {
        level: 'error',
        where: 'c01-quiz-a templateIds',
        message: '§8.2 최소 구성: 퀴즈 노드에 없는 문항 종류가 있습니다: find-bug',
      },
    ]);

    const longLesson = validBundle();
    const n = nodeOf(longLesson, 'c01-lesson-a');
    if (n.kind === 'lesson') n.body = 'a'.repeat(2001);
    expect(has(errors(longLesson), '§8.2 최소 구성: ')).toBe(true);
    if (n.kind === 'lesson') n.body = 'a'.repeat(2000);
    expect(errors(longLesson)).toEqual([]);
  });

  it('warns when a chapter has more than 3 lessons', () => {
    const b = validBundle();
    b.chapters[0]!.nodes.push(
      { id: 'c01-lesson-c', kind: 'lesson', title: '레슨', requires: [], body: '본' },
      { id: 'c01-lesson-d', kind: 'lesson', title: '레슨', requires: [], body: '본' },
    );
    nodeOf(b, 'c01-boss').requires.push('c01-lesson-c', 'c01-lesson-d');
    const out = checkStructure(b, none);
    expect(out.filter((i) => i.level === 'error')).toEqual([]);
    expect(out.some((i) => i.level === 'warning' && i.message.startsWith('§8.2 최소 구성: '))).toBe(true);
  });

  it('skips §8.2 for drafts but keeps structural errors', () => {
    const b = validBundle();
    b.chapters[0]!.nodes = b.chapters[0]!.nodes.filter((n) => n.id !== 'c01-lesson-b');
    nodeOf(b, 'c01-quiz-a').requires = ['c01-lesson-a'];
    nodeOf(b, 'c01-mission-a').requires = ['c01-lesson-a'];
    const drafts = new Set<ChapterId>(['c01']);
    expect(has(errors(b, none), '§8.2')).toBe(true);
    expect(errors(b, drafts)).toEqual([]);
    const q = nodeOf(b, 'c01-quiz-a');
    if (q.kind === 'quiz') q.templateIds.push('c01-q-zzz');
    const e = errors(b, drafts);
    expect(has(e, '->')).toBe(true);
    expect(has(e, '§8.2')).toBe(false);
  });
});

describe('title aliases', () => {
  it("flags an alias that is another boss's current title", () => {
    const b = twoChapterBundle();
    b.bosses['c01-boss']!.reward = { title: '첫 칭호', cosmetic: null, titleAliases: [] };
    b.bosses['c02-boss']!.reward = { title: '둘째 칭호', cosmetic: null, titleAliases: ['첫 칭호'] };
    const found = errors(b).filter((i) => i.message.includes('첫 칭호'));
    expect(found).toHaveLength(1);
    expect(found[0]?.message).toContain('c01-boss');
    expect(found[0]?.message).toContain('c02-boss');
  });

  it('flags an alias equal to its own current title', () => {
    const b = validBundle();
    b.bosses['c01-boss']!.reward = { title: '칭호', cosmetic: null, titleAliases: ['칭호'] };
    expect(has(errors(b), '칭호')).toBe(true);
  });

  it('flags an alias used twice', () => {
    const b = twoChapterBundle();
    b.bosses['c01-boss']!.reward = { title: '첫 칭호', cosmetic: null, titleAliases: ['옛 칭호'] };
    b.bosses['c02-boss']!.reward = { title: '둘째 칭호', cosmetic: null, titleAliases: ['옛 칭호', '옛 칭호'] };
    const found = errors(b).filter((i) => i.message.includes('옛 칭호'));
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]?.message).toContain('c01-boss');
    expect(found[0]?.message).toContain('c02-boss');
  });
});

describe('PROLOGUE_LIMITS', () => {
  it('has the prologue rule values', () => {
    expect(PROLOGUE_LIMITS).toEqual({
      sceneTextMax: 160,
      sharedMin: 3,
      sharedMax: 4,
      introMin: 1,
      introMax: 2,
      outro: 1,
      historyMin: 2,
      historyMax: 5,
    });
  });
});

describe('checkStructure prologue', () => {
  const withPrologue = (over: Partial<Prologue> = {}): ContentBundle => {
    const b = validBundle();
    const chapter = b.chapters[0];
    if (chapter === undefined) throw new Error('c01');
    chapter.prologue = { ...validPrologue(), ...over };
    return b;
  };

  it('accepts a prologue that follows the rules', () => {
    expect(errors(withPrologue())).toEqual([]);
  });

  it('requires a prologue in every non-draft chapter', () => {
    const b = twoChapterBundle();
    delete b.chapters[1]!.prologue;
    expect(errors(b)).toEqual([{ level: 'error', where: 'c02 prologue', message: '서막(prologue.yaml)이 없습니다' }]);
    expect(errors(b, new Set<ChapterId>(['c02']))).toEqual([]);
  });

  it('skips draft chapters', () => {
    const b = withPrologue({ scenes: [scene('shared')] });
    expect(errors(b, new Set<ChapterId>(['c01']))).toEqual([]);
  });

  it('rejects a scene longer than 160 code points', () => {
    const scenes = goodScenes();
    scenes[0] = scene('mudang', '가'.repeat(161));
    expect(has(errors(withPrologue({ scenes })), '160자')).toBe(true);
    scenes[0] = scene('mudang', '가'.repeat(160));
    expect(errors(withPrologue({ scenes }))).toEqual([]);
  });

  it('rejects 2 or 5 shared scenes', () => {
    for (const n of [2, 5]) {
      const scenes = [...FACTIONS.map((f) => scene(f)), ...shared(n), ...FACTIONS.map((f) => scene(f))];
      expect(has(errors(withPrologue({ scenes })), '공통 장면')).toBe(true);
    }
  });

  it('rejects a faction with no intro scene', () => {
    const scenes = [scene('mudang'), scene('sorim'), ...shared(3), ...FACTIONS.map((f) => scene(f))];
    expect(has(errors(withPrologue({ scenes })), 'magyo')).toBe(true);
  });

  it('rejects a faction scene between shared scenes', () => {
    const scenes = [
      ...FACTIONS.map((f) => scene(f)),
      scene('shared'),
      scene('mudang'),
      scene('shared'),
      scene('shared'),
      ...FACTIONS.map((f) => scene(f)),
    ];
    expect(has(errors(withPrologue({ scenes })), '사이')).toBe(true);
  });

  it('rejects two outro scenes for one faction', () => {
    const scenes = [...goodScenes(), scene('sorim')];
    expect(has(errors(withPrologue({ scenes })), '마무리')).toBe(true);
  });

  it('rejects 1 or 6 history entries', () => {
    for (const n of [1, 6]) {
      expect(has(errors(withPrologue({ history: history(n) })), '역사')).toBe(true);
    }
  });
});

describe('checkStructure epilogue', () => {
  const withEpilogue = (scenes: PrologueScene[]): ContentBundle => {
    const b = validBundle();
    const chapter = b.chapters[0];
    if (chapter === undefined) throw new Error('c01');
    chapter.epilogue = { title: '맺음말', scenes };
    return b;
  };
  const ending = (): PrologueScene[] => [...shared(2), ...FACTIONS.map((f) => scene(f)), scene('shared')];

  it('accepts scenes of which every faction sees as many', () => {
    expect(errors(withEpilogue(ending()))).toEqual([]);
  });

  it('rejects a scene longer than 160 code points', () => {
    const scenes = ending();
    scenes[0] = scene('shared', '가'.repeat(161));
    expect(errors(withEpilogue(scenes))).toEqual([
      { level: 'error', where: 'c01 epilogue scenes.0', message: '장면 글은 160자 이하여야 합니다 (161자)' },
    ]);
  });

  it('rejects an ending that is too short or too long for a faction', () => {
    const three = withEpilogue([...shared(2), scene('mudang'), scene('magyo')]);
    expect(errors(three)).toEqual([
      { level: 'error', where: 'c01 epilogue', message: '한 문파가 보는 장면은 3~8개여야 합니다 (문파: sorim, 2개)' },
    ]);
    expect(has(errors(withEpilogue(shared(9))), '9개')).toBe(true);
  });
});
