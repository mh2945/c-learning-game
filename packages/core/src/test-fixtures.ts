import type { ContentBundle, QuizTemplate } from './schema/content.ts';

function predictTemplate(n: number, concept: string): QuizTemplate {
  return {
    id: `c01-q-t${n}`,
    type: 'predict-output',
    concepts: [concept],
    variants: Array.from({ length: 6 }, (_, i) => ({
      type: 'predict-output' as const,
      prompt: `다음 코드의 출력은?`,
      explain: `printf는 ${i}를 그대로 출력한다.`,
      code: `#include <stdio.h>\nint main(void) {\n  printf("%d", ${i});\n  return 0;\n}`,
      expected: String(i),
    })),
  };
}

/** 테스트 전용 고정 번들. 호출마다 새 객체를 반환한다. */
export function makeBundle(): ContentBundle {
  const templates: ContentBundle['templates'] = {
    'c01-q-t1': predictTemplate(1, 'c01.printf'),
    'c01-q-t2': predictTemplate(2, 'c01.printf'),
    'c01-q-t3': predictTemplate(3, 'c01.printf'),
    'c01-q-t4': predictTemplate(4, 'c01.comment'),
    'c01-q-t5': predictTemplate(5, 'c01.comment'),
    'c01-q-t6': {
      id: 'c01-q-t6',
      type: 'mcq',
      concepts: ['c01.printf'],
      source: 'https://en.cppreference.com/w/c/io/fprintf',
      variants: [
        {
          type: 'mcq',
          prompt: '정수를 출력하는 printf 변환 지정자는?',
          explain: '%d가 부호 있는 십진 정수를 출력한다.',
          options: ['%d', '%s', '%c'],
          answer: 0,
        },
      ],
    },
  };
  return {
    formatVersion: 1,
    contentHash: 'fixture-hash',
    books: [{ id: 'c', order: 1, title: 'C언어 비급서', mark: 'C', small: 'c01', great: 'c02', assumes: [] }],
    chapters: [
      {
        id: 'c01',
        order: 1,
        title: '첫 걸음',
        concepts: [
          { id: 'c01.printf', name: 'printf' },
          { id: 'c01.comment', name: '주석' },
        ],
        nodes: [
          { id: 'c01-lesson-1', kind: 'lesson', title: '첫 출력', requires: [], body: 'printf로 글자를 출력해 봅시다.' },
          {
            id: 'c01-quiz-1',
            kind: 'quiz',
            title: '출력 퀴즈',
            requires: ['c01-lesson-1'],
            templateIds: ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5', 'c01-q-t6'],
            setSize: 5,
          },
          { id: 'c01-mission-1', kind: 'mission', title: '인사하기', requires: ['c01-quiz-1'], missionId: 'c01-m-hello' },
          {
            id: 'c01-boss-node',
            kind: 'boss',
            title: '첫 보스',
            requires: ['c01-quiz-1', 'c01-mission-1'],
            bossId: 'c01-boss',
          },
        ],
      },
      {
        id: 'c02',
        order: 2,
        title: '변수',
        concepts: [{ id: 'c02.var', name: '변수' }],
        nodes: [
          { id: 'c02-lesson-1', kind: 'lesson', title: '변수란', requires: ['c01-boss-node'], body: '변수는 값을 담는 이름표입니다.' },
        ],
      },
    ],
    templates,
    missions: {
      'c01-m-hello': {
        id: 'c01-m-hello',
        concepts: ['c01.printf'],
        title: '인사하기',
        prompt: 'Hello 를 출력하세요.',
        starter: '#include <stdio.h>\nint main(void) {\n  return 0;\n}',
        hints: ['printf를 사용하세요.', '문자열은 큰따옴표로 감쌉니다.'],
        tests: [{ stdin: '', expected: 'Hello', visible: true, mode: 'lenient' }],
        rules: [],
      },
    },
    bosses: {
      'c01-boss': {
        id: 'c01-boss',
        name: '출력 슬라임',
        hp: 80,
        attack: 20,
        templateIds: ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5'],
        finisherMissionId: 'c01-m-hello',
        reward: { title: '첫 출력의 용사', cosmetic: 'cape-red', titleAliases: [] },
      },
    },
  };
}

/** `makeBundle()` with a second book: C++, of which only the first chapter is written. */
export function makeTwoBooks(): ContentBundle {
  const bundle = makeBundle();
  const boss = bundle.bosses['c01-boss'];
  if (boss === undefined) throw new Error('the fixture has a boss');
  return {
    ...bundle,
    // Listed last first: the order is in the data, not in the list.
    books: [{ id: 'cpp', order: 2, title: 'C++ 비급서', mark: 'C++', small: null, great: null, assumes: [] }, ...bundle.books],
    chapters: [
      {
        id: 'cpp01',
        order: 1,
        title: 'C++의 첫걸음',
        concepts: [{ id: 'cpp01.iostream', name: 'iostream' }],
        nodes: [
          { id: 'cpp01-lesson-1', kind: 'lesson', title: '첫 출력', requires: [], body: 'std::cout으로 글자를 출력합니다.' },
          { id: 'cpp01-boss-node', kind: 'boss', title: '첫 보스', requires: ['cpp01-lesson-1'], bossId: 'cpp01-boss' },
        ],
      },
      ...bundle.chapters,
    ],
    bosses: { ...bundle.bosses, 'cpp01-boss': { ...boss, id: 'cpp01-boss', reward: { title: null, cosmetic: null, titleAliases: [] } } },
  };
}
