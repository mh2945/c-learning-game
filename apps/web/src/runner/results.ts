import { RUN_LIMITS, languageOf, type Mission, type RunRequest, type TestRunResult } from '@clg/core';

/** A test the runner never started because an earlier one ran out of time: a timeout of 0ms. */
export function isSkipped(r: TestRunResult): boolean {
  return r.outcome === 'timeout' && r.durationMs === 0;
}

/** Why a run ended as it did, in a sentence (the common cause first, for a timeout or too much output). */
export function outcomeText(r: TestRunResult): string {
  if (isSkipped(r)) return '건너뜀: 앞 테스트가 시간 제한을 넘어 실행하지 않았습니다.';
  switch (r.outcome) {
    case 'timeout':
      return '시간 제한(2초)을 넘었습니다. 끝나지 않는 반복문이 없는지 확인하십시오.';
    case 'output-limit':
      return '출력이 64KB를 넘어 실행을 멈췄습니다. 반복문이 끝없이 출력하지 않는지 확인하십시오.';
    case 'crash':
      return r.crashReason ?? '프로그램이 비정상 종료되었습니다.';
    case 'ok':
      return '정상 종료';
  }
}

/** Shown under the timeout sentence: the runner drops the output of a program it had to stop. */
export const TIMEOUT_OUTPUT_NOTE = '시간 제한을 넘은 프로그램은 그 전에 찍은 출력도 보여 줄 수 없습니다.';

export interface LineDiff {
  /** 1-based. */
  line: number;
  expected: string;
  /** The program's line ('' when it printed no such line). */
  actual: string;
  /** The first character (0-based) where the two differ; null when the lines are the same. */
  column: number | null;
}

function linesOf(text: string): string[] {
  return text.replace(/\n+$/, '').split('\n');
}

/**
 * The expected and actual output side by side, one entry per line (final line breaks left out). A line
 * that only one side has differs at its first character, even when the other side's line is empty.
 */
export function lineDiff(expected: string, actual: string): LineDiff[] {
  const want = linesOf(expected);
  const got = linesOf(actual);
  return Array.from({ length: Math.max(want.length, got.length) }, (_, i) => {
    const e = want[i];
    const a = got[i];
    let column: number | null = null;
    if (e === undefined || a === undefined) {
      column = 0;
    } else if (e !== a) {
      let c = 0;
      while (c < e.length && c < a.length && e[c] === a[c]) c++;
      column = c;
    }
    return { line: i + 1, expected: e ?? '', actual: a ?? '', column };
  });
}

/**
 * Why the runner would refuse this code or input (its request schema caps both), or null when both fit.
 * Checked before every run, so the learner gets a Korean reason instead of a rejected request.
 */
export function limitProblem(code: string, stdin?: string): string | null {
  if (code.length > RUN_LIMITS.codeMaxChars) {
    return `코드가 너무 깁니다. ${RUN_LIMITS.codeMaxChars}자 이하로 줄이십시오.`;
  }
  if (stdin !== undefined && stdin.length > RUN_LIMITS.stdinMaxChars) {
    return `입력이 너무 깁니다. ${RUN_LIMITS.stdinMaxChars}자 이하로 줄이십시오.`;
  }
  return null;
}

/** Why the runner would refuse these arguments, or null when it takes them. */
export function argsProblem(args: readonly string[]): string | null {
  if (args.length > RUN_LIMITS.maxArgs) return `인자가 너무 많습니다. ${RUN_LIMITS.maxArgs}개 이하로 줄이십시오.`;
  if (args.some((arg) => arg.length > RUN_LIMITS.argMaxChars)) {
    return `인자가 너무 깁니다. 하나를 ${RUN_LIMITS.argMaxChars}자 이하로 줄이십시오.`;
  }
  return null;
}

/** What a run request says of its program's language: nothing for C. `id` is of the chapter or anything in it. */
export const inLanguage = (id: string): Pick<RunRequest, 'language'> => (languageOf(id) === 'c' ? {} : { language: languageOf(id) });

/** The submit request for a mission: the code with every test, hidden ones included, minus `visible`. */
export function missionRunRequest(mission: Mission, code: string): RunRequest {
  return { code, ...inLanguage(mission.id), tests: mission.tests.map(({ visible: _visible, ...test }) => test) };
}
