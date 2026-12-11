import type { ContentBundle, Mission, QuizTemplate } from '@clg/core';

const HELLO = '#include <stdio.h>\nint main(void) {\n  printf("hello\\n");\n  return 0;\n}';

const LESSON_BODY = [
  'printf는 따옴표 안의 글자를 화면에 그대로 내보냅니다.',
  '```c\n' + HELLO + '\n```',
  '```text\nhello\n```',
].join('\n\n');

function mcq(): QuizTemplate {
  return {
    id: 'c01-q-mcq',
    type: 'mcq',
    concepts: ['c01.printf'],
    source: 'https://en.cppreference.com/w/c/io/fprintf',
    variants: [
      {
        type: 'mcq',
        prompt: 'int 값을 십진수로 내보내는 변환 지정자는 무엇입니까?',
        explain: '%d는 int를 십진수로 씁니다.',
        options: ['%d', '%s', '%c'],
        answer: 0,
      },
      {
        type: 'mcq',
        prompt: 'printf로 나이(int)를 쓸 때 고르는 지정자는 무엇입니까?',
        explain: '정수는 %d로 씁니다. %s는 문자열, %c는 문자 하나입니다.',
        options: ['%d', '%s', '%c'],
        answer: 0,
      },
    ],
  };
}

function predict(): QuizTemplate {
  return {
    id: 'c01-q-predict',
    type: 'predict-output',
    concepts: ['c01.printf'],
    variants: [0, 1].map((i) => ({
      type: 'predict-output' as const,
      prompt: '이 프로그램은 무엇을 출력합니까?',
      explain: `printf는 40 + ${i}의 값을 한 줄에 찍습니다.`,
      code: `#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 40 + ${i});\n  return 0;\n}`,
      expected: `${40 + i}\n`,
    })),
  };
}

function fill(): QuizTemplate {
  return {
    id: 'c01-q-fill',
    type: 'fill-blank',
    concepts: ['c01.printf'],
    variants: [10, 12].map((n) => ({
      type: 'fill-blank' as const,
      prompt: `값 ${n}의 십진수를 찍으려면 빈칸에 무엇을 넣습니까?`,
      explain: '%x는 16진수로 찍으므로 십진수에는 %d를 씁니다.',
      code: `#include <stdio.h>\nint main(void) {\n  printf("____\\n", ${n});\n  return 0;\n}`,
      options: ['%d', '%x'],
      answer: 0,
    })),
  };
}

function bug(): QuizTemplate {
  return {
    id: 'c01-q-bug',
    type: 'find-bug',
    concepts: ['c01.comment'],
    variants: ['hi', 'yo'].map((word) => ({
      type: 'find-bug' as const,
      prompt: '컴파일되지 않는 줄은 몇 번째 줄입니까?',
      explain: '3번째 줄의 주석이 닫히지 않아 그 뒤가 모두 주석이 됩니다.',
      code: `#include <stdio.h>\nint main(void) {\n  /* ${word} printf("${word}\\n");\n  return 0; }`,
      bugLine: 3,
      fixed: `#include <stdio.h>\nint main(void) {\n  /* ${word} */ printf("${word}\\n");\n  return 0; }`,
    })),
  };
}

function mission(id: string, title: string, hints: string[], tests: Mission['tests']): Mission {
  return {
    id,
    concepts: ['c01.printf'],
    title,
    prompt: '아래 출력이 나오게 프로그램을 고치십시오.',
    starter: '#include <stdio.h>\nint main(void) {\n  return 0;\n}',
    hints,
    tests,
  };
}

const testCase = (expected: string, visible: boolean): Mission['tests'][number] => ({
  stdin: '',
  expected,
  visible,
  mode: 'lenient',
});

/** A small two-chapter bundle for web tests. Every call returns a new object. */
export function makeTestBundle(): ContentBundle {
  return {
    formatVersion: 1,
    contentHash: 'web-test-bundle',
    chapters: [
      {
        id: 'c01',
        order: 1,
        title: '첫 장',
        concepts: [
          { id: 'c01.printf', name: 'printf 출력' },
          { id: 'c01.comment', name: '주석' },
        ],
        nodes: [
          { id: 'c01-lesson-a', kind: 'lesson', title: '첫 출력', requires: [], body: LESSON_BODY },
          {
            id: 'c01-quiz-a',
            kind: 'quiz',
            title: '출력 퀴즈',
            requires: ['c01-lesson-a'],
            templateIds: ['c01-q-mcq', 'c01-q-predict', 'c01-q-fill', 'c01-q-bug'],
            setSize: 4,
          },
          { id: 'c01-mission-a', kind: 'mission', title: '첫 미션', requires: ['c01-quiz-a'], missionId: 'c01-m-a' },
          { id: 'c01-boss-node', kind: 'boss', title: '글자좀 토벌', requires: ['c01-mission-a'], bossId: 'c01-boss' },
        ],
      },
      {
        id: 'c02',
        order: 2,
        title: '둘째 장',
        concepts: [{ id: 'c02.var', name: '변수' }],
        nodes: [
          {
            id: 'c02-lesson-a',
            kind: 'lesson',
            title: '변수',
            requires: ['c01-boss-node'],
            body: '변수는 값에 붙인 이름입니다.',
          },
        ],
      },
    ],
    templates: {
      'c01-q-mcq': mcq(),
      'c01-q-predict': predict(),
      'c01-q-fill': fill(),
      'c01-q-bug': bug(),
    },
    missions: {
      'c01-m-a': mission('c01-m-a', '첫 미션', ['printf를 쓰십시오.', '줄바꿈은 \\n입니다.'], [
        testCase('hi\n', true),
        testCase('hi\n', false),
      ]),
      'c01-m-boss': mission('c01-m-boss', '필살 출력', ['boss를 한 줄로 찍으십시오.'], [testCase('boss\n', true)]),
    },
    bosses: {
      'c01-boss': {
        id: 'c01-boss',
        name: '글자좀',
        hp: 60,
        attack: 50,
        templateIds: ['c01-q-mcq', 'c01-q-predict', 'c01-q-fill', 'c01-q-bug'],
        finisherMissionId: 'c01-m-boss',
        reward: { title: '좀 잡는 식자공', cosmetic: 'cape-red', titleAliases: [] },
      },
    },
  };
}
