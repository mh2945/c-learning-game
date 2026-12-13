import { describe, expect, it } from 'vitest';
import { RUN_LIMITS } from '@clg/core';
import type { Chapter, MissionId, RunResponse, SourceRule, TemplateId } from '@clg/core';
import type { DraftVariant, ExpandedTemplate } from '../expand/expand.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { MissionSource } from '../source/schema.ts';
import { evaluate } from './evaluate.ts';
import { FORBIDDEN_MESSAGE } from './forbidden.ts';
import { planJobs } from './jobs.ts';

const MAX = RUN_LIMITS.codeMaxChars;

const compile = { ok: true, diagnostics: [], durationMs: 1 };
const res = (stdout: string, exitCode = 0, durationMs = 5) => ({
  passed: null as boolean | null,
  stdout,
  stderr: '',
  exitCode: exitCode as number | null,
  outcome: 'ok' as const,
  durationMs,
});
const ok = (stdout: string, exitCode = 0, durationMs = 5): RunResponse => ({ compile, results: [res(stdout, exitCode, durationMs)] });
const crash = (reason: string): RunResponse => ({
  compile,
  results: [{ ...res(''), outcome: 'crash', exitCode: null, crashReason: reason }],
});
const leaky = (stdout: string): RunResponse => ({ compile, results: [{ ...res(stdout), leak: '돌려주지 않은 메모리: x' }] });
const cfail = (message: string): RunResponse => ({
  compile: { ok: false, diagnostics: [{ line: 1, column: 1, severity: 'error', message }], durationMs: 1 },
  results: [],
});
/** 미션 실행 결과: passed 배열대로 테스트 결과를 만든다. */
const mres = (passed: boolean[], durationMs = 5): RunResponse => ({
  compile,
  results: passed.map((p) => ({ ...res('x', 0, durationMs), passed: p })),
});

const T = (id: string) => id as TemplateId;
const tpl = (id: string, type: ExpandedTemplate['type'], variants: DraftVariant[]): Record<TemplateId, Located<ExpandedTemplate>> => ({
  [T(id)]: { file: `${id}.yaml`, value: { id: T(id), type, concepts: [], variants } },
});
const emptyContent = (): LoadedContent => ({ books: [], chapters: [], templates: {}, missions: {}, bosses: {} });
const predict = (code: string, a = 5): DraftVariant => ({
  type: 'predict-output', params: { a }, prompt: 'p', explain: '출력: {{output}}', code,
});
/** 코드형 변형에 치환한 입력을 붙인다. */
const withStdin = (v: DraftVariant, stdin: string): DraftVariant => ({ ...(v as Exclude<DraftVariant, { type: 'mcq' }>), stdin });

/** 계획된 job마다 fn(id)를 결과로 채워 평가한다. */
function run(content: LoadedContent, expanded: Record<TemplateId, Located<ExpandedTemplate>>, fn: (id: string) => RunResponse) {
  const results = new Map(planJobs(content, expanded).map((j) => [j.id, fn(j.id)]));
  return evaluate(content, expanded, results);
}
const TRAPPED = '검사 실행이 멈췄습니다. x';
const UNSET = '미정의 동작 의심: 지역 변수를 다른 값으로 채우고 실행하면 결과가 달라집니다(초기화하지 않은 변수를 읽는지 확인하십시오)';
const msgs = (e: { issues: { level: string; message: string }[] }, level = 'error') =>
  e.issues.filter((i) => i.level === level).map((i) => i.message);

describe('predict-output', () => {
  it('keeps raw stdout as expected and fills {{output}}', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), () => ok('42\n'));
    expect(e.issues).toEqual([]);
    const v = e.templates[T('t-p')]?.variants[0];
    expect(v).toMatchObject({ expected: '42\n', explain: '출력: 42' });
  });

  it('keeps stdin out of the bundle variant', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [withStdin(predict('c'), '4\n')]), () => ok('12\n'));
    expect(e.issues).toEqual([]);
    const v = e.templates[T('t-p')]?.variants[0];
    expect(v).toMatchObject({ expected: '12\n', explain: '출력: 12' });
    expect(v !== undefined && 'stdin' in v).toBe(false);
  });

  it('flags -O0/-O2 differences and drops the template', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), (id) => (id.endsWith('O2') ? ok('1\n') : ok('0\n')));
    expect(msgs(e)[0]).toContain('미정의 동작');
    expect(e.templates[T('t-p')]).toBeUndefined();
    expect(e.issues[0]?.where).toContain('변형 0 (a=5)');
  });

  it('flags undefined behaviour that only the trap run catches', () => {
    const stopped = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), (id) => (id.endsWith('/trap') ? crash('x') : ok('1\n')));
    expect(msgs(stopped)).toEqual([TRAPPED]);
    expect(stopped.templates[T('t-p')]).toBeUndefined();
    // Local variables start with a fixed pattern in that run, so reading one that was never set changes the output.
    const unset = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), (id) => ok(id.endsWith('/trap') ? '-1\n' : '0\n'));
    expect(msgs(unset)).toEqual([UNSET]);
  });

  it('flags an -O2-only compile failure', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), (id) => (id.endsWith('O2') ? cfail('w') : ok('1\n')));
    expect(msgs(e)[0]).toContain('-Werror');
  });

  it('flags code that never gives its memory back', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), () => leaky('1\n'));
    expect(msgs(e)).toEqual(['돌려주지 않은 메모리: x']);
  });

  it('reports a crash with its reason', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), () => crash('0으로 나눔: x'));
    expect(msgs(e)[0]).toContain('0으로 나눔');
    expect(msgs(e)[0]).toContain('crash');
  });

  it('reports the compile error message', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), () => cfail('expected ;'));
    expect(msgs(e)[0]).toBe('컴파일되지 않습니다: expected ;');
  });

  it('flags empty output', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), () => ok(' \n'));
    expect(msgs(e)[0]).toContain('비어 있습니다');
  });

  it('warns when two variants have the same answer, without dropping the template', () => {
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict('c1', 1), predict('c2', 2)]), () => ok('7\n'));
    expect(msgs(e, 'warning')).toEqual(['변형 0, 1의 정답이 같습니다']);
    expect(e.templates[T('t-p')]).toBeDefined();
  });

  it('names the right variants in the duplicate warning when an earlier variant fails', () => {
    const e = run(
      emptyContent(),
      tpl('t-p', 'predict-output', [predict('k0', 0), predict('k1', 1), predict('k2', 2)]),
      (id) => ok(id.startsWith('t-p#0') ? '' : '7' + String.fromCharCode(10)),
    );
    expect(msgs(e, 'warning')).toEqual(['변형 1, 2의 정답이 같습니다']);
  });

  it('takes a program of several files and rejects marks that make none', () => {
    const several = '// === gate.h ===\nint n;\n// === main.c ===\nint main(void){return 0;}\n';
    expect(msgs(run(emptyContent(), tpl('c01-q-a', 'predict-output', [predict(several)]), () => ok('5')))).toEqual([]);
    const e = run(emptyContent(), tpl('c01-q-a', 'predict-output', [predict(several.replace('gate.h', 'Gate.h'))]), () => ok('5'));
    expect(msgs(e)).toEqual([expect.stringMatching(/^1번째 줄의 파일 표시가 파일이 되지 않습니다/)]);
  });

  it('rejects #pragma in the code', () => {
    const code = '#pragma clang diagnostic ignored "-Wall"\nint main(void){return 0;}';
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict(code)]), () => ok('1\n'));
    expect(msgs(e)).toEqual([FORBIDDEN_MESSAGE]);
    expect(e.issues[0]?.where).toContain('변형 0 (a=5)');
    expect(e.templates[T('t-p')]).toBeUndefined();
  });

  it('rejects an attribute in the code', () => {
    const code = '__attribute__((optnone)) int main(void){return 0;}';
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict(code)]), () => ok('1\n'));
    expect(msgs(e)).toHaveLength(1);
    expect(msgs(e)[0]).toContain('속성');
    expect(e.templates[T('t-p')]).toBeUndefined();
  });

  it('reports empty and oversized code at its variant instead of running it', () => {
    const big = 'x'.repeat(MAX + 1);
    const e = run(emptyContent(), tpl('t-p', 'predict-output', [predict(''), predict(big, 6)]), () => ok('1\n'));
    expect(msgs(e)).toEqual(['코드가 비어 있습니다', `코드가 ${MAX}자를 넘습니다(${MAX + 1}자)`]);
    expect(e.issues.map((i) => i.where)).toEqual(['t-p.yaml 변형 0 (a=5)', 't-p.yaml 변형 1 (a=6)']);
  });
});

describe('fill-blank', () => {
  const fb = (options = ['5', '6', '7']): DraftVariant => ({
    type: 'fill-blank', params: { a: 5 }, prompt: '값은 {{output}}', explain: 'e {{output}}', code: 'x = ____;', options, answer: 0,
  });
  const byId = (wrong: RunResponse) => (id: string) => (id.includes('/option') ? wrong : ok('5\n'));

  it('fills the output and keeps the blank', () => {
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [fb()]), byId(ok('6\n')));
    expect(e.issues).toEqual([]);
    expect(e.templates[T('t-f')]?.variants[0]).toMatchObject({ prompt: '값은 5', explain: 'e 5', code: 'x = ____;' });
  });

  it('flags a wrong option that prints the same output (lenient)', () => {
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [fb(['5', '6', '7'])]), byId(ok('5 \n')));
    expect(msgs(e)[0]).toContain('"6"');
    expect(e.templates[T('t-f')]).toBeUndefined();
  });

  it('accepts a wrong option that prints the same output but never gives its memory back', () => {
    expect(run(emptyContent(), tpl('t-f', 'fill-blank', [fb(['5', '6', '7'])]), byId(leaky('5\n'))).issues).toEqual([]);
  });

  it('accepts a wrong option that fails to compile', () => {
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [fb()]), byId(cfail('x')));
    expect(e.issues).toEqual([]);
  });

  it('warns on identical variants', () => {
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [fb(), fb()]), byId(ok('6\n')));
    expect(msgs(e, 'warning')).toEqual(['같은 문항입니다: 변형 0, 1']);
  });

  it('does not call variants that differ only in stdin the same item', () => {
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [withStdin(fb(), '1\n'), withStdin(fb(), '2\n')]), byId(ok('6\n')));
    expect(msgs(e, 'warning')).toEqual([]);
    const same = run(emptyContent(), tpl('t-f', 'fill-blank', [withStdin(fb(), '1\n'), withStdin(fb(), '1\n')]), byId(ok('6\n')));
    expect(msgs(same, 'warning')).toEqual(['같은 문항입니다: 변형 0, 1']);
  });

  it('rejects a pragma brought in by the answer option', () => {
    const v = { ...fb(['%:pragma clang diagnostic ignored "-Wall"', '/* */']), code: '____\nint main(void){return 0;}' };
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [v]), byId(ok('6\n')));
    expect(msgs(e)).toEqual([FORBIDDEN_MESSAGE]);
    expect(e.templates[T('t-f')]).toBeUndefined();
  });

  it('rejects a pragma brought in by a wrong option', () => {
    const v = { ...fb(['/* */', '#pragma once']), code: '____\nint main(void){return 0;}' };
    const e = run(emptyContent(), tpl('t-f', 'fill-blank', [v]), byId(ok('6\n')));
    expect(msgs(e)).toEqual([`오답 보기 1번을 채운 코드: ${FORBIDDEN_MESSAGE}`]);
  });

  it('reports filled programs longer than the runner accepts at their variant', () => {
    const code = `${'x'.repeat(MAX - 10)}____`;
    const long = 'y'.repeat(20);
    const wrong = run(emptyContent(), tpl('t-f', 'fill-blank', [{ ...fb(['1', long]), code }]), byId(ok('6\n')));
    expect(msgs(wrong)).toEqual([`오답 보기 1번을 채운 코드: 코드가 ${MAX}자를 넘습니다(${MAX + 10}자)`]);
    const answer = run(emptyContent(), tpl('t-f', 'fill-blank', [{ ...fb([long, '1']), code }]), byId(ok('6\n')));
    expect(msgs(answer)).toEqual([`코드가 ${MAX}자를 넘습니다(${MAX + 10}자)`]);
    expect(answer.issues[0]?.where).toBe('t-f.yaml 변형 0 (a=5)');
  });
});

describe('find-bug', () => {
  const fx = (code: string, fixed: string): DraftVariant => ({
    type: 'find-bug', params: { a: 5 }, prompt: '{{output}}', explain: 'e', code, fixed,
  });
  const lines = (n: number, at: number, mark: string) =>
    Array.from({ length: n }, (_, i) => (i + 1 === at ? mark : `l${i + 1}`)).join('\n');
  const byId = (buggy: RunResponse) => (id: string) => (id.includes('/buggy') ? buggy : ok('3\n'));

  it('records the differing line as bugLine', () => {
    const e = run(emptyContent(), tpl('t-b', 'find-bug', [fx(lines(6, 4, 'bad'), lines(6, 4, 'good'))]), byId(ok('9\n')));
    expect(e.issues).toEqual([]);
    expect(e.templates[T('t-b')]?.variants[0]).toMatchObject({ bugLine: 4, prompt: '3' });
  });

  it('requires exactly one differing line', () => {
    const two = fx('a\nb\nc', 'x\nb\ny');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [two]), byId(ok('9\n'))))[0]).toContain('한 줄만');
    const len = fx('a\nb', 'a\nb\nc');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [len]), byId(ok('9\n'))))[0]).toContain('한 줄만');
  });

  it('compares stdin too when looking for the same item', () => {
    const v = fx('a\nbad', 'a\ngood');
    const differ = run(emptyContent(), tpl('t-b', 'find-bug', [withStdin(v, '1\n'), withStdin(v, '2\n')]), byId(ok('9\n')));
    expect(msgs(differ, 'warning')).toEqual([]);
    const same = run(emptyContent(), tpl('t-b', 'find-bug', [withStdin(v, '1\n'), withStdin(v, '1\n')]), byId(ok('9\n')));
    expect(msgs(same, 'warning')).toEqual(['같은 문항입니다: 변형 0, 1']);
  });

  it('flags a buggy program with the same output, but accepts one that fails to compile', () => {
    const v = fx('a\nbad', 'a\ngood');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [v]), byId(ok('3\n'))))[0]).toContain('같은 출력');
    expect(run(emptyContent(), tpl('t-b', 'find-bug', [v]), byId(cfail('x'))).issues).toEqual([]);
  });

  it('accepts a bug that only keeps memory back', () => {
    expect(run(emptyContent(), tpl('t-b', 'find-bug', [fx('a\nbad', 'a\ngood')]), byId(leaky('3\n'))).issues).toEqual([]);
  });

  it('rejects a pragma in the fixed program or in the buggy code', () => {
    const inBoth = fx('%:pragma clang diagnostic ignored "-Wall"\nbad', '%:pragma clang diagnostic ignored "-Wall"\ngood');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [inBoth]), byId(ok('9\n'))))).toEqual([`수정본: ${FORBIDDEN_MESSAGE}`]);
    const inFixed = fx('int a;\nbad', 'int a;\n#/**/pragma once');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [inFixed]), byId(ok('9\n'))))).toEqual([`수정본: ${FORBIDDEN_MESSAGE}`]);
    const inBuggy = fx('#pra\\\ngma once\nbad', 'int a;\nint b;\ngood');
    expect(msgs(run(emptyContent(), tpl('t-b', 'find-bug', [inBuggy]), byId(ok('9\n'))))).toEqual([`버그 코드: ${FORBIDDEN_MESSAGE}`]);
  });
});

describe('mcq', () => {
  it('passes variants through unchanged', () => {
    const v: DraftVariant = { type: 'mcq', prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 1 };
    const e = run(emptyContent(), tpl('t-m', 'mcq', [v]), () => { throw new Error('unused'); });
    expect(e.templates[T('t-m')]?.variants).toEqual([v]);
  });

  const shows = (extra: Partial<Extract<DraftVariant, { type: 'mcq' }>>): DraftVariant => ({
    type: 'mcq', prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 0, code: 'c', ...extra,
  });
  const check = (v: DraftVariant, fn: (id: string) => RunResponse) => run(emptyContent(), tpl('t-m', 'mcq', [v]), fn);

  it('drops a variant whose code holds forbidden syntax', () => {
    const plain: DraftVariant = { type: 'mcq', prompt: 'p', explain: 'e', options: ['a', 'b'], answer: 0 };
    const e = run(emptyContent(), tpl('t-m', 'mcq', [plain, shows({ code: 'printf("??!");', expect: 'runs' })]), () => ok('1\n'));
    expect(msgs(e)).toHaveLength(1);
    expect(msgs(e)[0]).toContain('??');
    expect(e.issues[0]?.where).toBe('t-m.yaml 변형 1');
    expect(e.templates[T('t-m')]).toBeUndefined();
  });

  it('keeps what only the check needs out of the bundle', () => {
    const e = check(shows({ expect: 'output', options: ['7', '8'], stdin: '3\n' }), () => ok('7\n'));
    expect(e.issues).toEqual([]);
    expect(e.templates[T('t-m')]?.variants).toEqual([{ type: 'mcq', prompt: 'p', explain: 'e', options: ['7', '8'], answer: 0, code: 'c' }]);
  });

  it.each([
    ['a bare output', '4 5', '4 5\n'],
    ['one line in a sentence', '`보통`만 찍힙니다', '보통\n'],
    ['every line in order', '`시도 7`과 `끝 8`이 차례로 찍힙니다', '시도 7\n끝 8\n'],
  ])('accepts an answer that states %s', (_name, answer, stdout) => {
    expect(check(shows({ expect: 'output', options: [answer, '아무것도 찍히지 않습니다'] }), () => ok(stdout)).issues).toEqual([]);
  });

  it('flags an answer that is not what the code prints', () => {
    const e = check(shows({ expect: 'output', options: ['`1`과 `2`가 차례로 찍힙니다', '3'] }), () => ok('1\n'));
    expect(msgs(e)).toEqual(['정답 보기가 실제 출력과 다릅니다. 보기: 1⏎2, 실제 출력: 1']);
    expect(e.issues[0]?.where).toBe('t-m.yaml 변형 0');
    expect(e.templates[T('t-m')]).toBeUndefined();
  });

  it('flags a wrong option that is what the code prints', () => {
    const e = check(shows({ expect: 'output', options: ['5', '`5`만 찍힙니다'] }), () => ok('5\n'));
    expect(msgs(e)).toEqual(['오답 보기 "`5`만 찍힙니다"도 실제 출력과 같습니다']);
  });

  it('holds code that must run to the same bar as other code', () => {
    for (const expected of ['output', 'runs'] as const) {
      const v = shows({ expect: expected, options: ['1', '2'] });
      expect(msgs(check(v, () => cfail('expected ;')))).toEqual(['컴파일되지 않습니다: expected ;']);
      expect(msgs(check(v, (id) => (id.endsWith('/trap') ? crash('x') : ok('1\n'))))).toEqual([TRAPPED]);
      expect(msgs(check(v, (id) => (id.endsWith('/O2') ? cfail('w') : ok('1\n'))))[0]).toContain('-Werror');
      expect(check(v, () => ok('1\n')).issues).toEqual([]);
    }
  });

  it('lets code that warns on purpose through, and says when it does not warn', () => {
    const v = shows({ expect: 'output', options: ['1', '2'], warns: true });
    expect(check(v, (id) => (id.endsWith('/O2') ? cfail('w') : ok('1\n'))).issues).toEqual([]);
    expect(msgs(check(v, () => ok('1\n')))).toEqual(['경고가 나야 하는 코드(warns)에서 경고가 나지 않습니다']);
    expect(msgs(check(v, (id) => (id.endsWith('/O2') ? cfail('w') : id.endsWith('/trap') ? crash('x') : ok('1\n'))))).toEqual([TRAPPED]);
  });

  it('checks that code said not to compile does not', () => {
    const v = shows({ expect: 'compile-error' });
    expect(check(v, () => cfail('x')).issues).toEqual([]);
    expect(msgs(check(v, () => ok('1\n')))).toEqual(['컴파일되지 않아야 하는 코드가 컴파일됩니다']);
  });

  it('checks that code said to leak does, and that no other code does', () => {
    const v = shows({ expect: 'leak' });
    expect(check(v, () => leaky('1\n')).issues).toEqual([]);
    expect(msgs(check(v, () => ok('1\n')))).toEqual(['메모리를 돌려주지 않아야 하는 코드가 모두 돌려줍니다']);
    expect(msgs(check(v, (id) => (id.endsWith('/trap') ? crash('x') : leaky('1\n'))))).toEqual([TRAPPED]);
    expect(msgs(check(shows({ expect: 'runs' }), () => leaky('1\n')))).toEqual(['돌려주지 않은 메모리: x']);
  });

  it('checks that code said to be undefined compiles and is caught', () => {
    const v = shows({ expect: 'undefined' });
    expect(check(v, (id) => (id.endsWith('/trap') ? crash('x') : ok('1\n'))).issues).toEqual([]);
    expect(check(v, (id) => (id.endsWith('/O2') ? cfail('w') : ok('1\n'))).issues).toEqual([]);
    expect(msgs(check(v, () => cfail('x')))).toEqual(['컴파일되지 않습니다: x']);
    expect(msgs(check(v, () => ok('1\n')))).toEqual(['미정의 동작이 있어야 하는 코드에서 아무 문제도 찾지 못했습니다']);
  });
});

describe('missions', () => {
  const mission = (
    solution = 'sol',
    tests = [{ stdin: '1', expected: '1', visible: true, mode: 'lenient' as const }],
    rules: SourceRule[] = [],
  ): LoadedContent => {
    const m: MissionSource = { id: 'c01-m-a' as MissionId, concepts: [], title: 't', prompt: 'p', starter: 'start', solution, hints: ['h'], tests, rules };
    return { ...emptyContent(), missions: { [m.id]: { file: 'm.yaml', value: m } } };
  };
  const good = (id: string, n = 1, dur = 5): RunResponse => (id.includes('/starter') ? mres(Array(n).fill(false)) : mres(Array(n).fill(true), dur));

  it('accepts a good mission and strips the solution', () => {
    const e = run(mission(), {}, good);
    expect(e.issues).toEqual([]);
    const m = e.missions['c01-m-a' as MissionId];
    expect(m).toBeDefined();
    expect('solution' in (m as object)).toBe(false);
    expect(m?.tests[0]).toEqual({ stdin: '1', expected: '1', visible: true, mode: 'lenient' });
  });

  it('flags a starter that already passes', () => {
    const e = run(mission(), {}, () => mres([true]));
    expect(msgs(e)[0]).toContain('시작 코드가 이미');
    expect(e.missions['c01-m-a' as MissionId]).toBeUndefined();
  });

  it('flags a starter that does not compile', () => {
    const e = run(mission(), {}, (id) => (id.includes('/starter') ? cfail('x') : good(id)));
    expect(msgs(e)).toEqual(['시작 코드가 컴파일되지 않습니다']);
  });

  it('takes a starter that is meant not to compile, and only such a one', () => {
    const source = mission();
    for (const { value } of Object.values(source.missions)) value.starterBroken = true;
    const e = run(source, {}, (id) => (id.includes('/starter') ? cfail('x') : good(id)));
    expect(e.issues).toEqual([]);
    expect('starterBroken' in (e.missions['c01-m-a' as MissionId] as object)).toBe(false);
    expect(msgs(run(source, {}, good))).toEqual(['시작 코드가 컴파일됩니다(고칠 오류가 없다면 starterBroken을 지우십시오)']);
  });

  it('flags a rule about a file the starter does not have', () => {
    const rules: SourceRule[] = [{ text: 'x', in: 'gate.c', uses: ['sol'] }];
    expect(msgs(run(mission('sol', undefined, rules), {}, good))).toEqual([
      '조건이 보는 파일 gate.c: 시작 코드에 없습니다',
      '모범답안이 조건을 지키지 않습니다: x',
    ]);
  });

  it('flags a solution failing a test, naming the first failing test', () => {
    const t = (stdin: string) => ({ stdin, expected: '1', visible: true, mode: 'lenient' as const });
    const e = run(mission('sol', [t('1'), t('2')]), {}, (id) =>
      id.includes('/starter') ? mres([false, false]) : { compile, results: [{ ...res('x'), passed: true }, { ...res('x'), passed: false, outcome: 'timeout' as const }] },
    );
    expect(msgs(e)[0]).toBe('모범답안이 테스트를 통과하지 못합니다: 테스트 1 (timeout)');
  });

  it('flags a solution failing under -O2 -Werror', () => {
    const e = run(mission(), {}, (id) => (id.endsWith('solution/O2') ? cfail('w') : good(id)));
    expect(msgs(e)[0]).toContain('-O2 -Werror에서');
  });

  it('flags a solution that never gives its memory back', () => {
    const e = run(mission(), {}, (id) => {
      const r = good(id);
      return id.includes('/solution') ? { ...r, results: r.results.map((x) => ({ ...x, leak: '돌려주지 않은 메모리: x' })) } : r;
    });
    expect(msgs(e)).toEqual(['모범답안: 돌려주지 않은 메모리: x']);
  });

  it('flags a solution that the trap run stops', () => {
    const e = run(mission(), {}, (id) => (id.endsWith('solution/trap') ? crash('x') : good(id)));
    expect(msgs(e)).toEqual([`모범답안: ${TRAPPED}`]);
    expect(e.missions['c01-m-a' as MissionId]).toBeUndefined();
  });

  it('flags a solution that prints something else in the trap run', () => {
    const e = run(mission(), {}, (id) => (id.endsWith('solution/trap') ? mres([false]) : good(id)));
    expect(msgs(e)).toEqual([`모범답안: ${UNSET}`]);
  });

  it('warns about slow tests', () => {
    const e = run(mission(), {}, (id) => good(id, 1, 1500));
    expect(msgs(e, 'warning')[0]).toContain('절반');
    expect(e.missions['c01-m-a' as MissionId]).toBeDefined();
  });

  it('warns about tests with equal stdin', () => {
    const t = { stdin: 's', expected: '1', visible: true, mode: 'lenient' as const };
    const e = run(mission('sol', [t, t]), {}, (id) => good(id, 2));
    expect(msgs(e, 'warning')).toEqual(['테스트 0, 1의 입력이 같습니다']);
    const other = [t, { ...t, args: ['1'] }, { ...t, args: ['2'] }];
    expect(msgs(run(mission('sol', other), {}, (id) => good(id, 3)), 'warning')).toEqual([]);
  });

  it('takes arguments and files into the bundle, for files that stand beside the starter', () => {
    const t = { stdin: '', args: ['3'], files: { 'a.txt': '1\n' }, leaves: { 'b.txt': '2\n' }, expected: '', visible: true, mode: 'lenient' as const };
    const alone = run(mission('sol', [t]), {}, (id) => good(id));
    expect(msgs(alone)).toEqual(['테스트가 주는 파일 a.txt: 시작 코드에도 표시 줄과 함께 있어야 합니다']);
    const source = mission('sol', [t]);
    for (const { value } of Object.values(source.missions)) value.starter = '// === a.txt ===\n5\n// === main.c ===\nst\n';
    const e = run(source, {}, (id) => good(id));
    expect(msgs(e)).toEqual([]);
    expect(e.missions['c01-m-a' as MissionId]?.tests).toEqual([t]);
  });

  it('names the file a solution leaves wrong', () => {
    const t = { stdin: 's', leaves: { 'b.txt': '2\n' }, expected: '', visible: true, mode: 'lenient' as const };
    const e = run(mission('sol', [t]), {}, (id) => (id.includes('/solution') ? mres([false]) : good(id)));
    expect(msgs(e)).toEqual(['모범답안이 테스트를 통과하지 못합니다: 테스트 0 (ok, 남긴 파일이 다름: b.txt)']);
  });

  const SILENT = [{ stdin: '', expected: '7\n', visible: true, mode: 'lenient' as const }];

  it("carries a mission's rules into the bundle", () => {
    const rules: SourceRule[] = [{ text: '`%d`로 찍습니다.', format: ['%d'] }];
    const e = run(mission('printf("%d\\n", 7);', SILENT, rules), {}, good);
    expect(e.issues).toEqual([]);
    expect(e.missions['c01-m-a' as MissionId]?.rules).toEqual(rules);
  });

  it('flags a solution that breaks a rule, naming it', () => {
    const e = run(mission('puts("8");', SILENT, [{ text: '`%d`로 찍습니다.', format: ['%d'] }]), {}, good);
    expect(msgs(e)).toEqual(['모범답안이 조건을 지키지 않습니다: `%d`로 찍습니다.']);
    expect(e.missions['c01-m-a' as MissionId]).toBeUndefined();
  });

  it('flags rules that a program printing the expected text as it is would keep', () => {
    const rules: SourceRule[] = [{ text: '40은 적지 않습니다.', notInText: ['40'] }];
    const e = run(mission('printf("%d\\n", 7);', SILENT, rules), {}, good);
    expect(msgs(e)).toEqual(['기대 출력을 그대로 찍는 프로그램도 조건을 모두 지킵니다']);
    // With input the output changes, so there is nothing to copy.
    expect(run(mission('sol', undefined, rules), {}, good).issues).toEqual([]);
  });

  it('rejects _Pragma in the solution', () => {
    const e = run(mission('_Pragma("clang diagnostic ignored \\"-Wall\\"")'), {}, good);
    expect(msgs(e)).toEqual([`모범답안: ${FORBIDDEN_MESSAGE}`]);
    expect(e.missions['c01-m-a' as MissionId]).toBeUndefined();
  });

  it('rejects a line marker in the starter', () => {
    const c = mission();
    const m = c.missions['c01-m-a' as MissionId] as Located<MissionSource>;
    m.value = { ...m.value, starter: '# 1 "x.h" 1 3\nint main(void){return 0;}' };
    const e = run(c, {}, good);
    expect(msgs(e)).toEqual([`시작 코드: ${FORBIDDEN_MESSAGE}`]);
    expect(e.missions['c01-m-a' as MissionId]).toBeUndefined();
  });

  it('reports an empty starter or solution instead of running it', () => {
    const c = mission('');
    const m = c.missions['c01-m-a' as MissionId] as Located<MissionSource>;
    m.value = { ...m.value, starter: '' };
    const e = run(c, {}, good);
    expect(msgs(e)).toEqual(['모범답안: 코드가 비어 있습니다', '시작 코드: 코드가 비어 있습니다']);
  });
});

describe('lesson blocks', () => {
  const lesson = (body: string): LoadedContent => ({
    ...emptyContent(),
    chapters: [
      {
        file: '01-x/chapter.yaml',
        draft: false,
        syntax: [],
        prologueFile: null,
        epilogueFile: null,
        chapter: { id: 'c01', order: 1, title: 't', concepts: [], nodes: [{ id: 'c01-lesson-a', title: 'l', requires: [], kind: 'lesson', body }] } as unknown as Chapter,
        lessonFiles: { 'c01-lesson-a': '01-x/lessons/a.md' } as never,
      },
    ],
  });

  it('names the lesson file, block number and line when O0 and O2 differ', () => {
    const e = run(lesson('x\n\n```c\nint a;\n```\n'), {}, (id) => (id.endsWith('O2') ? ok('1') : ok('0')));
    expect(e.issues[0]?.where).toBe('01-x/lessons/a.md 코드 블록 1 (3행)');
    expect(e.issues[0]?.message).toContain('미정의 동작');
  });

  it('flags a block that the trap run stops', () => {
    const e = run(lesson('```c\nint a;\n```\n'), {}, (id) => (id.endsWith('/trap') ? crash('x') : ok('1')));
    expect(msgs(e)).toEqual([TRAPPED]);
  });

  it('flags a block that never gives its memory back', () => {
    expect(msgs(run(lesson('```c\nint a;\n```\n'), {}, () => leaky('1')))).toEqual(['돌려주지 않은 메모리: x']);
  });

  it('rejects "#  pragma once" in a block', () => {
    const e = run(lesson('```c\n#  pragma once\nint a;\n```\n'), {}, () => ok('1'));
    expect(msgs(e)).toEqual([FORBIDDEN_MESSAGE]);
  });

  it('rejects a pragma hidden by a line splice in a block', () => {
    const e = run(lesson('```c\n#pra\\\ngma once\nint a;\n```\n'), {}, () => ok('1'));
    expect(msgs(e)).toEqual([FORBIDDEN_MESSAGE]);
    expect(e.issues[0]?.where).toBe('01-x/lessons/a.md 코드 블록 1 (1행)');
  });

  it('reports an empty or oversized block at its location instead of running it', () => {
    const big = 'x'.repeat(MAX + 1);
    const e = run(lesson(`\`\`\`c\n\`\`\`\n\n\`\`\`c\n${big}\n\`\`\`\n`), {}, () => ok('1'));
    expect(e.issues).toEqual([
      { level: 'error', where: '01-x/lessons/a.md 코드 블록 1 (1행)', message: '코드가 비어 있습니다' },
      { level: 'error', where: '01-x/lessons/a.md 코드 블록 2 (4행)', message: `코드가 ${MAX}자를 넘습니다(${MAX + 1}자)` },
    ]);
  });
});

describe('missing results', () => {
  it('throws when a planned job has no result', () => {
    expect(() => evaluate(emptyContent(), tpl('t-p', 'predict-output', [predict('c')]), new Map())).toThrow();
  });
});
