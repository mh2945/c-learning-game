import { RUN_LIMITS } from '@clg/core';
import type { MissionId, RunRequest, TemplateId } from '@clg/core';
import { LIMITS } from '@clg/runner';
import type { ExpandedTemplate } from '../expand/expand.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { MissionSource } from '../source/schema.ts';
import { cCodeBlocks } from '../source/markdown.ts';

export interface RunJob {
  id: string;
  req: RunRequest;
}

/** 테스트 한 개가 이 시간을 넘으면 경고한다(실행 한계의 절반). */
export const HEADROOM_MS = LIMITS.execTimeoutMs / 2;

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

export function missionRequest(m: MissionSource, code: string): RunRequest {
  return {
    code,
    tests: m.tests.map(({ stdin, expected, mode }) => ({ stdin, expected, mode })),
  };
}

export function planJobs(
  content: LoadedContent,
  expanded: Record<TemplateId, Located<ExpandedTemplate>>,
): RunJob[] {
  const jobs: RunJob[] = [];
  const add = (id: string, req: RunRequest): void => {
    if (unrunnableReason(req.code) === undefined) jobs.push({ id, req });
  };
  const pair = (prefix: string, code: string): void => {
    add(`${prefix}/O0`, { code, optLevel: 'O0' });
    add(`${prefix}/O2`, { code, optLevel: 'O2' });
  };
  const single = (id: string, code: string): void => {
    add(`${id}/O0`, { code, optLevel: 'O0' });
  };

  for (const [tid, { value: t }] of Object.entries(expanded)) {
    t.variants.forEach((v, i) => {
      if (v.type === 'predict-output') {
        pair(`${tid}#${i}`, v.code);
      } else if (v.type === 'fill-blank') {
        pair(`${tid}#${i}/answer`, fillBlank(v.code, v.options[v.answer] as string));
        v.options.forEach((option, j) => {
          if (j !== v.answer) single(`${tid}#${i}/option${j}`, fillBlank(v.code, option));
        });
      } else if (v.type === 'find-bug') {
        pair(`${tid}#${i}/fixed`, v.fixed);
        single(`${tid}#${i}/buggy`, v.code);
      }
    });
  }

  for (const [mid, { value: m }] of Object.entries(content.missions) as [MissionId, Located<MissionSource>][]) {
    for (const level of ['O0', 'O2'] as const) {
      add(`${mid}/solution/${level}`, { ...missionRequest(m, m.solution), optLevel: level });
    }
    add(`${mid}/starter/O0`, { ...missionRequest(m, m.starter), optLevel: 'O0' });
  }

  for (const ch of content.chapters) {
    for (const node of ch.chapter.nodes) {
      if (node.kind !== 'lesson') continue;
      cCodeBlocks(node.body).forEach((block, k) => pair(`${node.id}/block${k}`, block.code));
    }
  }
  return jobs;
}
