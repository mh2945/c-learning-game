import { OPT_LEVELS, RUN_LIMITS, languageOf } from '@clg/core';
import type { MissionId, NodeId, OptLevel, RunRequest, TemplateId } from '@clg/core';
import { LIMITS } from '@clg/runner';
import type { ExpandedTemplate } from '../expand/expand.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { MissionSource } from '../source/schema.ts';
import { programBlocks } from '../source/markdown.ts';

export interface RunJob {
  id: string;
  req: RunRequest;
}

/** 테스트 한 개가 이 시간을 넘으면 경고한다(실행 한계의 절반). */
export const HEADROOM_MS = LIMITS.execTimeoutMs / 2;

/**
 * 퀴즈 변형의 실행 하나가 어느 프로그램인지: 출력 예측 코드와 객관식에 보이는 코드(`code`), 빈칸 채우기 정답(`answer`)과
 * 오답 보기(`{ option }`)를 채운 코드, 버그 찾기 수정본(`fixed`)과 버그 코드(`buggy`).
 */
export type JobProgram = 'code' | 'answer' | 'fixed' | 'buggy' | { option: number };

function programPart(program: JobProgram): string {
  if (typeof program === 'object') return `/option${program.option}`;
  return program === 'code' ? '' : `/${program}`;
}

/** job id를 만드는 유일한 도우미다. planJobs가 계획한 id와 evaluate가 찾는 id가 어긋나지 않게 둘 다 이것만 쓴다. */
export const jobId = {
  variant: (templateId: TemplateId, variant: number, program: JobProgram, level: OptLevel): string =>
    `${templateId}#${variant}${programPart(program)}/${level}`,
  mission: (missionId: MissionId, program: 'solution' | 'starter', level: OptLevel): string =>
    `${missionId}/${program}/${level}`,
  lessonBlock: (nodeId: NodeId, block: number, level: OptLevel): string => `${nodeId}/block${block}/${level}`,
};

/**
 * 실행기가 받지 않는 코드(빈 코드, RUN_LIMITS.codeMaxChars 초과)면 그 이유를 돌려준다.
 * planJobs는 이런 코드를 계획하지 않고, evaluate가 위치와 함께 오류로 보고한다.
 */
export function unrunnableReason(code: string): string | undefined {
  if (code.length === 0) return '코드가 비어 있습니다';
  if (code.length > RUN_LIMITS.codeMaxChars) return `코드가 ${RUN_LIMITS.codeMaxChars}자를 넘습니다(${code.length}자)`;
  return undefined;
}

/** fill-blank 코드의 빈칸에 보기 하나를 채운다. 보기 안의 `$`가 치환 패턴으로 해석되지 않게 함수로 넘긴다. */
export function fillBlank(code: string, option: string): string {
  return code.replace('____', () => option);
}

/** C++ 장의 프로그램이라는 표시. C에는 아무 키도 더하지 않는다(저장된 결과의 캐시 키가 그대로 남는다). */
const inLanguage = (id: string): Pick<RunRequest, 'language'> => (languageOf(id) === 'c' ? {} : { language: languageOf(id) });

export function missionRequest(m: MissionSource, code: string): RunRequest {
  return {
    ...inLanguage(m.id),
    code,
    tests: m.tests.map(({ visible: _visible, ...test }) => test),
  };
}

export function planJobs(
  content: LoadedContent,
  expanded: Record<TemplateId, Located<ExpandedTemplate>>,
): RunJob[] {
  const jobs: RunJob[] = [];
  const add = (id: string, req: RunRequest): void => {
    if (unrunnableReason(req.code) === undefined) jobs.push({ id, req: { ...inLanguage(id), ...req } });
  };
  /**
   * 테스트 없이 한 번 실행하는 요청. 퀴즈 변형의 입력(`stdin`)이 있으면 넣고, 없으면 키를 두지 않는다
   * (입력이 없는 콘텐츠의 캐시 키가 그대로 남는다).
   */
  const free = (code: string, optLevel: OptLevel, stdin: string | undefined): RunRequest =>
    stdin === undefined ? { code, optLevel } : { code, stdin, optLevel };
  /** 옳아야 하는 코드를 모든 수준(-O0, -O2, 트랩)으로 한 번씩 실행한다. `id`는 수준을 받아 job id를 만든다. */
  const everyLevel = (id: (level: OptLevel) => string, code: string, stdin?: string): void => {
    for (const level of OPT_LEVELS) add(id(level), free(code, level, stdin));
  };
  const single = (id: string, code: string, stdin?: string): void => {
    add(id, free(code, 'O0', stdin));
  };

  for (const [tid, { value: t }] of Object.entries(expanded)) {
    t.variants.forEach((v, i) => {
      if (v.type === 'mcq') {
        if (v.code !== undefined) everyLevel((level) => jobId.variant(tid, i, 'code', level), v.code, v.stdin);
        return;
      }
      // 변형의 실행은 모두(코드, 정답, 오답 보기, 수정본, 버그 코드) 같은 입력을 받는다.
      const { stdin } = v;
      const at = (program: JobProgram) => (level: OptLevel): string => jobId.variant(tid, i, program, level);
      if (v.type === 'predict-output') {
        everyLevel(at('code'), v.code, stdin);
      } else if (v.type === 'fill-blank') {
        everyLevel(at('answer'), fillBlank(v.code, v.options[v.answer] as string), stdin);
        v.options.forEach((option, j) => {
          if (j !== v.answer) single(jobId.variant(tid, i, { option: j }, 'O0'), fillBlank(v.code, option), stdin);
        });
      } else {
        everyLevel(at('fixed'), v.fixed, stdin);
        single(jobId.variant(tid, i, 'buggy', 'O0'), v.code, stdin);
      }
    });
  }

  for (const [mid, { value: m }] of Object.entries(content.missions) as [MissionId, Located<MissionSource>][]) {
    for (const level of OPT_LEVELS) {
      add(jobId.mission(mid, 'solution', level), { ...missionRequest(m, m.solution), optLevel: level });
    }
    add(jobId.mission(mid, 'starter', 'O0'), { ...missionRequest(m, m.starter), optLevel: 'O0' });
  }

  for (const ch of content.chapters) {
    for (const node of ch.chapter.nodes) {
      if (node.kind !== 'lesson') continue;
      programBlocks(node.body).forEach((block, k) => everyLevel((level) => jobId.lessonBlock(node.id, k, level), block.code));
    }
  }
  return jobs;
}
