import type { Language } from '@clg/core';
import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

function walk(node: Nodes, visit: (n: Nodes) => void): void {
  visit(node);
  if ('children' in node) for (const child of node.children) walk(child, visit);
}

function collect(md: string): Nodes[] {
  const out: Nodes[] = [];
  walk(fromMarkdown(md), (n) => out.push(n));
  return out;
}

/** 원시 HTML 노드(블록·인라인) 전부. line은 1부터. */
export function findRawHtml(md: string): { line: number; html: string }[] {
  const out: { line: number; html: string }[] = [];
  for (const n of collect(md)) {
    if (n.type === 'html') out.push({ line: n.position?.start.line ?? 1, html: n.value });
  }
  return out;
}

/** A table's delimiter row: `|---|:--:|`. It has at least one bar, or it would be a rule or a heading mark. */
const TABLE_RULE = /^(?=.*\|)\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

/** The line of each table's delimiter row. The game's Markdown has no tables, so one shows as bars and dashes. */
export function findTables(md: string): number[] {
  return collect(md).flatMap((n) => {
    if (n.type !== 'paragraph' || n.position === undefined) return [];
    const { start, end } = n.position;
    const lines = md.slice(start.offset, end.offset).split('\n');
    return lines.flatMap((line, i) => (i > 0 && TABLE_RULE.test(line) ? [start.line + i] : []));
  });
}

/**
 * The lines where `**` stays on the screen as two stars. A closing mark does not count as one when a code mark,
 * quote or bracket stands before it and a letter after it, which Korean particles cause all the time: **`int`**에.
 */
export function findLooseMarks(md: string): number[] {
  const lines = collect(md).flatMap((n) =>
    n.type === 'text' && n.position !== undefined
      ? n.value.split('\n').flatMap((line, i) => (line.includes('**') ? [n.position!.start.line + i] : []))
      : [],
  );
  return [...new Set(lines)];
}

/** 코드 블록 전부. `lang`은 없으면 빈 문자열이다. */
export function codeBlocks(md: string): { line: number; lang: string; code: string }[] {
  const out: { line: number; lang: string; code: string }[] = [];
  for (const n of collect(md)) {
    if (n.type === 'code') out.push({ line: n.position?.start.line ?? 1, lang: n.lang ?? '', code: n.value });
  }
  return out;
}

/** 실행할 수 있는 코드 블록: lang이 c나 cpp인 것. */
export function programBlocks(md: string): { line: number; lang: Language; code: string }[] {
  return codeBlocks(md).flatMap(({ line, lang, code }) => (lang === 'c' || lang === 'cpp' ? [{ line, lang, code }] : []));
}

/** 인라인 코드 전부. */
export function inlineCodes(md: string): string[] {
  return collect(md).flatMap((n) => (n.type === 'inlineCode' ? [n.value] : []));
}

/** 본문 글자 수(코드 블록·인라인 코드 제외). */
export function proseLength(md: string): number {
  let total = 0;
  for (const n of collect(md)) if (n.type === 'text') total += n.value.length;
  return total;
}
