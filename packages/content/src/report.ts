import type { ContentIssue } from './issues.ts';

/** 오류를 먼저, 경고를 나중에 한 줄씩 쓴다. */
export function formatIssues(issues: readonly ContentIssue[]): string {
  const line = (i: ContentIssue): string => `${i.level === 'error' ? '오류' : '경고'}  ${i.where}: ${i.message}`;
  return [
    ...issues.filter((i) => i.level === 'error').map(line),
    ...issues.filter((i) => i.level === 'warning').map(line),
  ].join('\n');
}

export function exitCodeFor(issues: readonly ContentIssue[], strict: boolean): 0 | 1 {
  return issues.some((i) => i.level === 'error' || (strict && i.level === 'warning')) ? 1 : 0;
}
