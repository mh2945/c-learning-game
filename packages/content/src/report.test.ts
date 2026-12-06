import { describe, expect, it } from 'vitest';
import type { ContentIssue } from './issues.ts';
import { exitCodeFor, formatIssues } from './report.ts';

const warning: ContentIssue = { level: 'warning', where: 'a.yaml', message: '경고입니다' };
const error: ContentIssue = { level: 'error', where: 'b.yaml', message: '오류입니다' };

describe('exitCodeFor', () => {
  it('treats warnings as failures only in strict mode', () => {
    expect(exitCodeFor([warning], false)).toBe(0);
    expect(exitCodeFor([warning], true)).toBe(1);
  });
  it('fails on errors', () => {
    expect(exitCodeFor([error], false)).toBe(1);
    expect(exitCodeFor([], true)).toBe(0);
  });
});

describe('formatIssues', () => {
  it('writes errors before warnings', () => {
    expect(formatIssues([warning, error])).toBe('오류  b.yaml: 오류입니다\n경고  a.yaml: 경고입니다');
  });
  it('is empty without issues', () => {
    expect(formatIssues([])).toBe('');
  });
});
