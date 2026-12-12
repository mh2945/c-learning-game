import { codeColumns, widestLine } from '@clg/core';
import type { ContentBundle } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import { codeBlocks } from '../source/markdown.ts';

/**
 * How many columns of code a 1280px window shows without scrolling sideways, at the default code size:
 * `page` in a lesson or the mission editor, `question` beside the battle stage (line numbers included),
 * `prompt` in a mission's narrow problem column, which sets its samples at the body size.
 */
export const CODE_COLUMNS = { page: 56, prompt: 32, question: 62 } as const;

/** Warnings for lesson blocks, mission prompts and starters and question code too wide for the 1280px layout. */
export function checkWidth(bundle: ContentBundle): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const check = (where: string, subject: string, columns: number, max: number): void => {
    if (columns <= max) return;
    issues.push({ level: 'warning', where, message: `${subject} ${columns}칸입니다(최대 ${max}칸, 한글은 2칸)` });
  };

  for (const chapter of bundle.chapters) {
    for (const node of chapter.nodes) {
      if (node.kind !== 'lesson') continue;
      for (const { line, code } of codeBlocks(node.body)) {
        check(`${node.id} body`, `${line}행 코드 블록의 폭이`, widestLine(code), CODE_COLUMNS.page);
      }
    }
  }
  for (const m of Object.values(bundle.missions)) {
    check(`${m.id} starter`, '코드의 폭이', widestLine(m.starter), CODE_COLUMNS.page);
    for (const { line, code } of codeBlocks(m.prompt)) {
      check(`${m.id} prompt`, `${line}행 코드 블록의 폭이`, widestLine(code), CODE_COLUMNS.prompt);
    }
  }
  for (const t of Object.values(bundle.templates)) {
    // The variants of a template differ only in values, so the widest one speaks for all.
    const widths = t.variants.map(codeColumns);
    const widest = Math.max(...widths);
    const subject = t.type === 'find-bug' ? '코드의 폭이 줄 번호까지' : '코드의 폭이';
    check(`${t.id} variants.${widths.indexOf(widest)}.code`, subject, widest, CODE_COLUMNS.question);
  }
  return issues;
}
