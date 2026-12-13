import { describe, expect, it } from 'vitest';
import type { LoadedContent } from '../source/load.ts';
import { collectTextUnits } from './units.ts';

const content = {
  chapters: [
    {
      file: '01-x/chapter.yaml',
      draft: false,
      chapter: {
        id: 'c01',
        title: '챕터 제목',
        prologue: {
          title: '서막 제목',
          scenes: [{ for: 'mudang', speaker: '화자 이름', text: '서막 장면 글' }],
          history: [{ year: 1972, fact: '역사 사실 글', source: 'https://example.com/hist' }],
        },
        epilogue: { title: '맺음말 제목', scenes: [{ for: 'shared', text: '맺음말 장면 글' }] },
        nodes: [{ id: 'c01-l-a', kind: 'lesson', title: '레슨 제목', body: '레슨 본문입니다' }],
      },
      prologueFile: '01-x/prologue.yaml',
      epilogueFile: '01-x/epilogue.yaml',
      lessonFiles: { 'c01-l-a': '01-x/lessons/a.md' },
    },
  ],
  templates: {
    'c01-q-a': {
      file: '01-x/quizzes/c01-q-a.yaml',
      value: {
        id: 'c01-q-a',
        type: 'mcq',
        variants: [{ prompt: '질문', explain: '변형 해설', source: 'https://en.cppreference.com/w/c' }],
      },
    },
  },
  missions: {
    'c01-m-a': {
      file: '01-x/missions/c01-m-a.yaml',
      value: { id: 'c01-m-a', description: '미션 설명', hints: ['첫째 힌트', '둘째 힌트'] },
    },
  },
  bosses: { 'c01-boss': { file: '01-x/boss.yaml', value: { id: 'c01-boss', name: '보스 이름' } } },
} as unknown as LoadedContent;

describe('collectTextUnits', () => {
  const units = collectTextUnits(content);
  const find = (text: string) => units.find((u) => u.text === text);

  it('collects lesson bodies with the lesson file, variant explains and mission hints', () => {
    expect(find('레슨 본문입니다')?.where).toContain('01-x/lessons/a.md');
    expect(find('변형 해설')?.where).toContain('01-x/quizzes/c01-q-a.yaml');
    expect(find('둘째 힌트')?.where).toContain('hints');
    expect(find('보스 이름')).toBeDefined();
  });

  it('skips id, source, file, type, kind and mode values', () => {
    const texts = units.map((u) => u.text);
    expect(texts).not.toContain('https://en.cppreference.com/w/c');
    expect(texts).not.toContain('c01-q-a');
    expect(texts).not.toContain('mcq');
    expect(texts).not.toContain('lesson');
  });

  it('collects prologue text under prologue.yaml and skips its source', () => {
    for (const text of ['서막 제목', '화자 이름', '서막 장면 글', '역사 사실 글']) {
      const where = find(text)?.where ?? '';
      expect(where).toContain('01-x/prologue.yaml');
      expect(where).not.toContain('chapter.yaml');
    }
    expect(units.map((u) => u.text)).not.toContain('https://example.com/hist');
  });

  it('collects the ending under epilogue.yaml', () => {
    for (const text of ['맺음말 제목', '맺음말 장면 글']) expect(find(text)?.where).toContain('01-x/epilogue.yaml');
  });
});
