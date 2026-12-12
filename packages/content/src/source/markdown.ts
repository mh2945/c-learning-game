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

/** 코드 블록 전부. `lang`은 없으면 빈 문자열이다. */
export function codeBlocks(md: string): { line: number; lang: string; code: string }[] {
  const out: { line: number; lang: string; code: string }[] = [];
  for (const n of collect(md)) {
    if (n.type === 'code') out.push({ line: n.position?.start.line ?? 1, lang: n.lang ?? '', code: n.value });
  }
  return out;
}

/** lang이 c인 코드 블록. */
export function cCodeBlocks(md: string): { line: number; code: string }[] {
  return codeBlocks(md).flatMap(({ line, lang, code }) => (lang === 'c' ? [{ line, code }] : []));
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
