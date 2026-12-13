import { compareOutput, dataFiles, filesOf, judgeMission, normalizeOutput, strayMarks, unmetRules, wrongFiles } from '@clg/core';
import type { Mission, MissionId, OptLevel, QuizTemplate, QuizVariant, RunResponse, TemplateId } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import { fillOutput } from '../expand/expand.ts';
import type { DraftVariant, ExpandedTemplate, ParamValues } from '../expand/expand.ts';
import { cCodeBlocks } from '../source/markdown.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import { readsInput } from '../source/schema.ts';
import { forbiddenReason } from './forbidden.ts';
import { HEADROOM_MS, fillBlank, jobId, unrunnableReason } from './jobs.ts';
import type { JobProgram } from './jobs.ts';
import { LIMITS } from '@clg/runner';

export interface Evaluation {
  templates: Record<TemplateId, QuizTemplate>;
  missions: Record<MissionId, Mission>;
  issues: ContentIssue[];
}

type Results = ReadonlyMap<string, RunResponse>;

/** 파일 표시처럼 생겼지만 여러 파일로 읽히지 않는 줄(core의 files.ts). 그대로 두면 전체가 main.c 하나로 컴파일된다. */
function markProblem(code: string): string | undefined {
  const line = strayMarks(code)[0];
  return line === undefined
    ? undefined
    : `${line}번째 줄의 파일 표시가 파일이 되지 않습니다. 표시는 첫 줄부터 두고, 이름은 gate.h처럼 소문자로 적고, main.c가 있어야 합니다`;
}

/** 실행 결과를 보기 전에 거르는 코드 문제: 실행기가 받지 않는 크기(planJobs가 계획하지 않음), 금지 구문(P1), 잘못된 파일 표시. */
function codeProblem(code: string): string | undefined {
  return unrunnableReason(code) ?? forbiddenReason(code) ?? markProblem(code);
}

function need(results: Results, id: string): RunResponse {
  const r = results.get(id);
  if (r === undefined) throw new Error(`실행 결과가 없습니다: ${id}`);
  return r;
}

function firstError(r: RunResponse): string {
  return r.compile.diagnostics.find((d) => d.severity === 'error')?.message ?? '';
}

const UNSET =
  '미정의 동작 의심: 지역 변수를 다른 값으로 채우고 실행하면 결과가 달라집니다(초기화하지 않은 변수를 읽는지 확인하십시오)';

/** 트랩 실행(clangArgs의 trap) 판정. `same`은 멈추지 않았을 때 출력이 기준과 같은지를 본다. */
function trapProblem(rt: RunResponse, same: boolean): string | undefined {
  if (!rt.compile.ok) return `검사용으로 컴파일되지 않습니다: ${firstError(rt)}`;
  const crash = rt.results.find((r) => r.outcome === 'crash');
  if (crash !== undefined) return `검사 실행이 멈췄습니다. ${crash.crashReason ?? '이유를 알 수 없습니다.'}`;
  return same ? undefined : UNSET;
}

/**
 * 프로그램 하나를 모든 수준으로 실행한 결과의 기준 판정. 통과하면 O0 stdout, 아니면 오류 메시지.
 * `warns`는 일부러 경고가 나는 코드다. -Werror로는 컴파일되지 않으므로 -O2 결과는 트랩 실행으로만 비교한다.
 * `leaks`는 일부러 메모리를 돌려주지 않는 코드다. 나머지 코드는 빌린 메모리를 모두 돌려주어야 한다.
 */
function baseline(
  run: (level: OptLevel) => RunResponse,
  { warns = false, leaks = false }: { warns?: boolean; leaks?: boolean } = {},
): { stdout: string } | { error: string } {
  const r0 = run('O0');
  const r2 = run('O2');
  if (!r0.compile.ok) return { error: `컴파일되지 않습니다: ${firstError(r0)}` };
  const a = r0.results[0];
  if (a === undefined || a.outcome !== 'ok') {
    const reason = a?.crashReason === undefined ? '' : ` (${a.crashReason})`;
    return { error: `실행이 정상 종료되지 않았습니다: ${a?.outcome ?? 'none'}${reason}` };
  }
  if (warns) {
    if (r2.compile.ok) return { error: '경고가 나야 하는 코드(warns)에서 경고가 나지 않습니다' };
  } else {
    if (!r2.compile.ok) return { error: '-O2 -Werror로 컴파일되지 않습니다(경고를 없애야 합니다)' };
    const b = r2.results[0];
    if (b === undefined || b.outcome !== a.outcome || b.stdout !== a.stdout || b.exitCode !== a.exitCode) {
      return { error: '미정의 동작 의심: -O0과 -O2 결과가 다릅니다' };
    }
  }
  const rt = run('trap');
  const t = rt.results[0];
  const same = t?.outcome === a.outcome && t.stdout === a.stdout && t.exitCode === a.exitCode;
  const problem = trapProblem(rt, same);
  if (problem !== undefined) return { error: problem };
  if (leaks) return a.leak === undefined ? { error: '메모리를 돌려주지 않아야 하는 코드가 모두 돌려줍니다' } : { stdout: a.stdout };
  return a.leak === undefined ? { stdout: a.stdout } : { error: a.leak };
}

/** The output an mcq option states: each inline code span is one line; an option with no span is all output. */
function statedOutput(option: string): string {
  const spans = [...option.matchAll(/`([^`\n]+)`/g)].map((m) => m[1] as string);
  return spans.length === 0 ? option : spans.join('\n');
}

/** Text on one line for a message, with line ends made visible. */
function oneLine(text: string): string {
  return normalizeOutput(text, 'lenient').trimEnd().replaceAll('\n', '⏎');
}

/** Whether the code shown in an mcq variant does what its `expect` says; the problems found otherwise. */
function mcqCodeProblems(v: Extract<DraftVariant, { type: 'mcq' }>, run: (level: OptLevel) => RunResponse): string[] {
  const problem = codeProblem(v.code ?? '');
  if (problem !== undefined) return [problem];
  if (v.expect === 'compile-error') return run('O0').compile.ok ? ['컴파일되지 않아야 하는 코드가 컴파일됩니다'] : [];
  const b = baseline(run, { warns: v.warns === true, leaks: v.expect === 'leak' });
  if (v.expect === 'undefined') {
    if (!run('O0').compile.ok) return 'error' in b ? [b.error] : [];
    return 'error' in b ? [] : ['미정의 동작이 있어야 하는 코드에서 아무 문제도 찾지 못했습니다'];
  }
  if ('error' in b) return [b.error];
  if (v.expect !== 'output') return [];
  const problems: string[] = [];
  v.options.forEach((option, j) => {
    const same = compareOutput(statedOutput(option), b.stdout, 'lenient');
    if (j === v.answer && !same) {
      problems.push(`정답 보기가 실제 출력과 다릅니다. 보기: ${oneLine(statedOutput(option))}, 실제 출력: ${oneLine(b.stdout)}`);
    } else if (j !== v.answer && same) {
      problems.push(`오답 보기 "${option}"도 실제 출력과 같습니다`);
    }
  });
  return problems;
}

/** Whether a wrong program does just what the right one does: the same output, with all memory given back. */
function sameOutput(r: RunResponse, expected: string): boolean {
  const res = r.compile.ok ? r.results[0] : undefined;
  return res !== undefined && res.outcome === 'ok' && res.leak === undefined && compareOutput(res.stdout, expected, 'lenient');
}

function paramLabel(params: ParamValues): string {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
}

function evaluateTemplate(
  file: string,
  t: ExpandedTemplate,
  results: Results,
  issues: ContentIssue[],
): QuizTemplate | undefined {
  const before = issues.length;
  const error = (where: string, message: string): void => {
    issues.push({ level: 'error', where, message });
  };
  const warn = (message: string): void => {
    issues.push({ level: 'warning', where: file, message });
  };
  const base = { id: t.id, type: t.type, concepts: t.concepts, ...(t.source === undefined ? {} : { source: t.source }) };

  if (t.type === 'mcq') {
    const variants = t.variants.flatMap((v, i) => {
      if (v.type !== 'mcq') return [];
      if (v.code !== undefined) {
        const run = (level: OptLevel): RunResponse => need(results, jobId.variant(t.id, i, 'code', level));
        for (const problem of mcqCodeProblems(v, run)) error(`${file} 변형 ${i}`, problem);
      }
      // expect, stdin, warns are for this check only.
      const { expect: _expect, stdin: _stdin, warns: _warns, ...shown } = v;
      return [shown];
    });
    if (issues.slice(before).some((x) => x.level === 'error')) return undefined;
    return { ...base, variants } as QuizTemplate;
  }

  const out: QuizVariant[] = [];
  const expecteds: (string | undefined)[] = [];
  t.variants.forEach((v, i) => {
    const params = (v as Exclude<DraftVariant, { type: 'mcq' }>).params;
    const where = `${file} 변형 ${i} (${paramLabel(params)})`;
    const result = (program: JobProgram, level: OptLevel): RunResponse => need(results, jobId.variant(t.id, i, program, level));
    const judged = (code: string, program: JobProgram): { stdout: string } | undefined => {
      const problem = codeProblem(code);
      if (problem !== undefined) return void error(where, problem);
      const b = baseline((level) => result(program, level));
      if ('error' in b) return void error(where, b.error);
      return b;
    };

    if (v.type === 'predict-output') {
      const b = judged(v.code, 'code');
      if (b === undefined) return void expecteds.push(undefined);
      if (normalizeOutput(b.stdout, 'lenient') === '') {
        expecteds.push(undefined);
        return void error(where, '출력이 비어 있습니다');
      }
      expecteds.push(normalizeOutput(b.stdout, 'lenient'));
      // 번들 변형에는 stdin을 넣지 않는다(D3). 입력은 prompt의 {{input}}으로 이미 보인다.
      out.push({ type: 'predict-output', prompt: v.prompt, explain: fillOutput(v.explain, b.stdout), code: v.code, expected: b.stdout });
    } else if (v.type === 'fill-blank') {
      const b = judged(fillBlank(v.code, v.options[v.answer] as string), 'answer');
      if (b === undefined) return;
      for (let j = 0; j < v.options.length; j++) {
        if (j === v.answer) continue;
        const problem = codeProblem(fillBlank(v.code, v.options[j] as string));
        if (problem !== undefined) return void error(where, `오답 보기 ${j}번을 채운 코드: ${problem}`);
        if (sameOutput(result({ option: j }, 'O0'), b.stdout)) {
          return void error(where, `오답 보기 "${v.options[j]}"도 같은 출력을 냅니다`);
        }
      }
      out.push({
        type: 'fill-blank',
        prompt: fillOutput(v.prompt, b.stdout),
        explain: fillOutput(v.explain, b.stdout),
        code: v.code,
        options: v.options,
        answer: v.answer,
      });
    } else if (v.type === 'find-bug') {
      const fixedProblem = codeProblem(v.fixed);
      if (fixedProblem !== undefined) return void error(where, `수정본: ${fixedProblem}`);
      const buggyProblem = codeProblem(v.code);
      if (buggyProblem !== undefined) return void error(where, `버그 코드: ${buggyProblem}`);
      const a = v.code.split('\n');
      const f = v.fixed.split('\n');
      const diff = Array.from({ length: Math.max(a.length, f.length) }, (_, n) => n).filter((n) => a[n] !== f[n]);
      if (a.length !== f.length || diff.length !== 1) {
        return void error(where, `버그 코드와 수정본은 정확히 한 줄만 달라야 합니다(다른 줄 ${diff.length}개, 줄 수 ${a.length}/${f.length})`);
      }
      const b = judged(v.fixed, 'fixed');
      if (b === undefined) return;
      if (sameOutput(result('buggy', 'O0'), b.stdout)) {
        return void error(where, '버그 코드가 수정본과 같은 출력을 냅니다');
      }
      out.push({
        type: 'find-bug',
        prompt: fillOutput(v.prompt, b.stdout),
        explain: fillOutput(v.explain, b.stdout),
        code: v.code,
        bugLine: (diff[0] as number) + 1,
        fixed: v.fixed,
      });
    }
  });

  // 입력(stdin)이 다르면 코드가 같아도 다른 문항이다.
  for (let i = 0; i < t.variants.length; i++) {
    for (let j = i + 1; j < t.variants.length; j++) {
      const a = t.variants[i] as DraftVariant;
      const b = t.variants[j] as DraftVariant;
      if (t.type === 'predict-output') {
        if (expecteds[i] !== undefined && expecteds[i] === expecteds[j]) warn(`변형 ${i}, ${j}의 정답이 같습니다`);
      } else if (t.type === 'fill-blank' && a.type === 'fill-blank' && b.type === 'fill-blank') {
        if (a.code === b.code && a.options[a.answer] === b.options[b.answer] && a.stdin === b.stdin) {
          warn(`같은 문항입니다: 변형 ${i}, ${j}`);
        }
      } else if (a.type === 'find-bug' && b.type === 'find-bug' && a.code === b.code && a.stdin === b.stdin) {
        warn(`같은 문항입니다: 변형 ${i}, ${j}`);
      }
    }
  }

  if (issues.slice(before).some((x) => x.level === 'error')) return undefined;
  return { ...base, variants: out } as QuizTemplate;
}

/** A program that prints the expected output as it is, with nothing worked out. */
function programCopying(tests: readonly { expected: string }[]): string {
  const text = JSON.stringify(tests[0]?.expected ?? '').replaceAll('%', '%%');
  return `#include <stdio.h>\nint main(void) { printf(${text}); return 0; }`;
}

function evaluateMission(file: string, m: LoadedContent['missions'][MissionId]['value'], results: Results, issues: ContentIssue[]): Mission | undefined {
  const before = issues.length;
  const push = (level: ContentIssue['level'], message: string): void => {
    issues.push({ level, where: file, message });
  };
  const n = m.tests.length;
  // The tests alone: the rules have messages of their own below.
  const testsPass = (resp: RunResponse, code: string): boolean => judgeMission(resp, m, code).testsPassed;

  const solutionProblem = codeProblem(m.solution);
  if (solutionProblem !== undefined) {
    push('error', `모범답안: ${solutionProblem}`);
  } else {
    const s0 = need(results, jobId.mission(m.id, 'solution', 'O0'));
    const s2 = need(results, jobId.mission(m.id, 'solution', 'O2'));
    const st = need(results, jobId.mission(m.id, 'solution', 'trap'));
    const trapped = trapProblem(st, testsPass(st, m.solution));
    const leak = s0.results.find((r) => r.leak !== undefined)?.leak;
    if (!testsPass(s0, m.solution)) {
      if (!s0.compile.ok) {
        push('error', `모범답안이 컴파일되지 않습니다: ${firstError(s0)}`);
      } else {
        const k = Math.max(0, s0.results.findIndex((r) => r.passed !== true));
        const wrong = wrongFiles(m.tests[k]?.leaves, s0.results[k]?.files, m.tests[k]?.mode);
        const files = wrong.length === 0 ? '' : `, 남긴 파일이 다름: ${wrong.join(', ')}`;
        push('error', `모범답안이 테스트를 통과하지 못합니다: 테스트 ${k} (${s0.results[k]?.outcome ?? 'none'}${files})`);
      }
    } else if (!testsPass(s2, m.solution)) {
      push('error', '모범답안이 -O2 -Werror에서 통과하지 못합니다(경고 또는 미정의 동작 의심)');
    } else if (trapped !== undefined) {
      push('error', `모범답안: ${trapped}`);
    } else if (leak !== undefined) {
      push('error', `모범답안: ${leak}`);
    } else {
      s0.results.forEach((r, k) => {
        if (r.durationMs > HEADROOM_MS) {
          push('warning', `테스트 ${k} 실행에 ${Math.round(r.durationMs)}ms가 걸립니다(한계 ${LIMITS.execTimeoutMs}ms의 절반 초과)`);
        }
      });
    }
  }

  const starterProblem = codeProblem(m.starter);
  if (starterProblem !== undefined) {
    push('error', `시작 코드: ${starterProblem}`);
  } else {
    const st = need(results, jobId.mission(m.id, 'starter', 'O0'));
    if (m.starterBroken === true) {
      if (st.compile.ok) push('error', '시작 코드가 컴파일됩니다(고칠 오류가 없다면 starterBroken을 지우십시오)');
    } else if (!st.compile.ok) push('error', '시작 코드가 컴파일되지 않습니다');
    else if (testsPass(st, m.starter)) push('error', '시작 코드가 이미 모든 테스트를 통과합니다');
  }

  const names = filesOf(m.starter).map((f) => f.name);
  for (const { in: file } of m.rules) {
    if (file !== undefined && !names.includes(file)) push('error', `조건이 보는 파일 ${file}: 시작 코드에 없습니다`);
  }
  for (const rule of unmetRules(m.rules, m.solution)) push('error', `모범답안이 조건을 지키지 않습니다: ${rule.text}`);
  if (m.rules.length > 0 && !readsInput(m.tests) && unmetRules(m.rules, programCopying(m.tests)).length === 0) {
    push('error', '기대 출력을 그대로 찍는 프로그램도 조건을 모두 지킵니다');
  }

  // The learner tries the program with the texts beside the code, so a file only the tests have would be a surprise.
  const beside = dataFiles(m.starter);
  for (const name of new Set(m.tests.flatMap((t) => Object.keys(t.files ?? {})))) {
    if (!Object.hasOwn(beside, name)) push('error', `테스트가 주는 파일 ${name}: 시작 코드에도 표시 줄과 함께 있어야 합니다`);
  }

  const inputs = m.tests.map(({ stdin, args, files }) => JSON.stringify([stdin, args, files]));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (inputs[i] === inputs[j]) push('warning', `테스트 ${i}, ${j}의 입력이 같습니다`);
    }
  }

  if (issues.slice(before).some((x) => x.level === 'error')) return undefined;
  return {
    id: m.id,
    concepts: m.concepts,
    title: m.title,
    prompt: m.prompt,
    starter: m.starter,
    hints: m.hints,
    tests: m.tests,
    rules: m.rules,
  };
}

export function evaluate(
  content: LoadedContent,
  expanded: Record<TemplateId, Located<ExpandedTemplate>>,
  results: Results,
): Evaluation {
  const issues: ContentIssue[] = [];
  const templates: Record<TemplateId, QuizTemplate> = {};
  const missions: Record<MissionId, Mission> = {};

  for (const [id, located] of Object.entries(expanded)) {
    const t = evaluateTemplate(located.file, located.value, results, issues);
    if (t !== undefined) templates[id as TemplateId] = t;
  }
  for (const [id, located] of Object.entries(content.missions)) {
    const m = evaluateMission(located.file, located.value, results, issues);
    if (m !== undefined) missions[id as MissionId] = m;
  }
  for (const ch of content.chapters) {
    for (const node of ch.chapter.nodes) {
      if (node.kind !== 'lesson') continue;
      const file = ch.lessonFiles[node.id] ?? ch.file;
      cCodeBlocks(node.body).forEach((block, k) => {
        const where = `${file} 코드 블록 ${k + 1} (${block.line}행)`;
        const problem = codeProblem(block.code);
        if (problem !== undefined) return void issues.push({ level: 'error', where, message: problem });
        const b = baseline((level) => need(results, jobId.lessonBlock(node.id, k, level)));
        if ('error' in b) issues.push({ level: 'error', where, message: b.error });
      });
    }
  }
  return { templates, missions, issues };
}
