import { RUN_LIMITS, type Mission } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { runResult } from '../test/fake-runner.ts';
import { argsProblem, isSkipped, limitProblem, lineDiff, missionRunRequest, outcomeText, TIMEOUT_OUTPUT_NOTE } from './results.ts';

describe('isSkipped', () => {
  it('is a timeout that never ran', () => {
    expect(isSkipped(runResult({ outcome: 'timeout', durationMs: 0 }))).toBe(true);
    expect(isSkipped(runResult({ outcome: 'timeout', durationMs: 2003 }))).toBe(false);
    expect(isSkipped(runResult({ outcome: 'ok', durationMs: 0 }))).toBe(false);
  });
});

describe('outcomeText', () => {
  it.each([
    ['a skipped test', runResult({ outcome: 'timeout', durationMs: 0 }), '건너뜀: 앞 테스트가 시간 제한을 넘어 실행하지 않았습니다.'],
    [
      'a timeout',
      runResult({ outcome: 'timeout', durationMs: 2003 }),
      '시간 제한(2초)을 넘었습니다. 끝나지 않는 반복문이 없는지 확인하십시오.',
    ],
    [
      'output over the limit',
      runResult({ outcome: 'output-limit' }),
      '출력이 64KB를 넘어 실행을 멈췄습니다. 반복문이 끝없이 출력하지 않는지 확인하십시오.',
    ],
    ['a crash with its reason', runResult({ outcome: 'crash', crashReason: '0으로 나누었습니다.' }), '0으로 나누었습니다.'],
    ['a crash without a reason', runResult({ outcome: 'crash' }), '프로그램이 비정상 종료되었습니다.'],
    ['a normal end', runResult(), '정상 종료'],
  ])('words %s', (_case, result, text) => {
    expect(outcomeText(result)).toBe(text);
  });

  it('has a note for what a timeout cannot show', () => {
    expect(TIMEOUT_OUTPUT_NOTE).toMatch(/출력/);
  });
});

describe('lineDiff', () => {
  it('compares line by line without the final line break and finds the first different character', () => {
    expect(lineDiff('a\nbc\n', 'a\nbd')).toStrictEqual([
      { line: 1, expected: 'a', actual: 'a', column: null },
      { line: 2, expected: 'bc', actual: 'bd', column: 1 },
    ]);
  });

  it('marks a line that one side lacks at its first character', () => {
    expect(lineDiff('a\nb\n', 'a\n')).toStrictEqual([
      { line: 1, expected: 'a', actual: 'a', column: null },
      { line: 2, expected: 'b', actual: '', column: 0 },
    ]);
    expect(lineDiff('a\n\nb', 'a\n')[1]).toStrictEqual({ line: 2, expected: '', actual: '', column: 0 });
  });

  // Grading leaves trailing line breaks out too, so they never show as a difference.
  it('leaves out every final line break', () => {
    expect(lineDiff('a\n\n', 'a\n')).toStrictEqual([{ line: 1, expected: 'a', actual: 'a', column: null }]);
  });

  it('marks where one line is a prefix of the other', () => {
    expect(lineDiff('abc', 'ab')).toStrictEqual([{ line: 1, expected: 'abc', actual: 'ab', column: 2 }]);
    expect(lineDiff('ab', 'ab ')).toStrictEqual([{ line: 1, expected: 'ab', actual: 'ab ', column: 2 }]);
  });
});

describe('limitProblem', () => {
  it('explains code over the limit', () => {
    expect(limitProblem('x'.repeat(RUN_LIMITS.codeMaxChars + 1))).toBe('코드가 너무 깁니다. 32000자 이하로 줄이십시오.');
    expect(limitProblem('x'.repeat(RUN_LIMITS.codeMaxChars))).toBeNull();
  });

  it('explains input over the limit', () => {
    expect(limitProblem('int main;', 'x'.repeat(RUN_LIMITS.stdinMaxChars + 1))).toBe(
      '입력이 너무 깁니다. 16000자 이하로 줄이십시오.',
    );
    expect(limitProblem('int main;', 'x'.repeat(RUN_LIMITS.stdinMaxChars))).toBeNull();
  });

  it('names the code first when both are over', () => {
    expect(limitProblem('x'.repeat(40000), 'x'.repeat(20000))).toMatch(/^코드가/);
  });
});

describe('argsProblem', () => {
  it('explains too many or too long arguments', () => {
    expect(argsProblem(['1', '2'])).toBeNull();
    expect(argsProblem(Array.from({ length: RUN_LIMITS.maxArgs + 1 }, () => 'a'))).toBe('인자가 너무 많습니다. 8개 이하로 줄이십시오.');
    expect(argsProblem(['a'.repeat(RUN_LIMITS.argMaxChars + 1)])).toBe('인자가 너무 깁니다. 하나를 100자 이하로 줄이십시오.');
  });
});

describe('missionRunRequest', () => {
  it('says that a mission of the C++ chapters is in C++', () => {
    const mission = { id: 'cpp01-m-hello', tests: [] } as unknown as Mission;
    expect(missionRunRequest(mission, 'int main() {}')).toStrictEqual({ code: 'int main() {}', language: 'cpp', tests: [] });
  });

  it('sends the code with every test, without the visible flag', () => {
    const mission = {
      id: 'c01-m-a',
      tests: [
        { stdin: '3\n', expected: '9\n', visible: true, mode: 'lenient' },
        { stdin: '', args: ['3'], files: { 'a.txt': '1' }, leaves: { 'b.txt': '2' }, expected: 'x', visible: false, mode: 'exact' },
      ],
    } as Pick<Mission, 'id' | 'tests'> as Mission;
    expect(missionRunRequest(mission, 'int main;')).toStrictEqual({
      code: 'int main;',
      tests: [
        { stdin: '3\n', expected: '9\n', mode: 'lenient' },
        { stdin: '', args: ['3'], files: { 'a.txt': '1' }, leaves: { 'b.txt': '2' }, expected: 'x', mode: 'exact' },
      ],
    });
  });
});
