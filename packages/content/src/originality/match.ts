import { normalizeNewlines } from '../source/text.ts';

export const ORIGINALITY_WINDOW = 30;
export const MIN_REFERENCE_CHARS = 10_000;
export const REFERENCE_PDF_NAMES = ['c_main.pdf', 'cpp_main.pdf'] as const;

/** 줄 전체가 이 중 하나에 맞으면 관용구 줄이다. 어느 C 프로그램에나 나오므로 일치로 세지 않는다. */
export const IDIOM_LINE_PATTERNS: readonly RegExp[] = [
  /^\s*#\s*include\s*[<"][^>"]+[>"]\s*$/,
  /^\s*int\s+main\s*\(\s*(void)?\s*\)\s*\{?\s*$/,
  /^\s*return\s+0\s*;\s*\}?\s*$/,
  /^\s*[{}]\s*;?\s*$/,
  /^\s*```[a-z]*\s*$/,
];

export function normalizeForOriginality(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
}

export interface TextUnit {
  where: string;
  text: string;
}

export interface Overlap {
  where: string;
  /** 정규화된 우리 텍스트, 최대 80자 */
  excerpt: string;
  length: number;
  /** PDF 파일 이름 */
  reference: string;
}

const EXCERPT_MAX = 80;

interface Segment {
  where: string;
  text: string;
}

/** 관용구 줄을 경계로 나누고, 남은 줄 묶음을 하나씩 정규화한다. */
function segmentsOf(unit: TextUnit): Segment[] {
  const segments: Segment[] = [];
  let run: string[] = [];
  const flush = (): void => {
    if (run.length > 0) segments.push({ where: unit.where, text: normalizeForOriginality(run.join('\n')) });
    run = [];
  };
  for (const line of normalizeNewlines(unit.text).split('\n')) {
    if (IDIOM_LINE_PATTERNS.some((p) => p.test(line))) flush();
    else run.push(line);
  }
  flush();
  return segments;
}

export function findOverlaps(
  units: readonly TextUnit[],
  reference: { name: string; text: string },
  window: number = ORIGINALITY_WINDOW,
): Overlap[] {
  const segments = units.flatMap(segmentsOf);
  const index = new Map<string, Array<[number, number]>>();
  segments.forEach((seg, si) => {
    for (let pos = 0; pos + window <= seg.text.length; pos++) {
      const key = seg.text.slice(pos, pos + window);
      const list = index.get(key);
      if (list === undefined) index.set(key, [[si, pos]]);
      else list.push([si, pos]);
    }
  });
  if (index.size === 0) return [];

  const hits = segments.map(() => new Set<number>());
  const ref = normalizeForOriginality(reference.text);
  for (let i = 0; i + window <= ref.length; i++) {
    const found = index.get(ref.slice(i, i + window));
    if (found === undefined) continue;
    for (const [si, pos] of found) hits[si]?.add(pos);
  }

  const overlaps: Overlap[] = [];
  segments.forEach((seg, si) => {
    const positions = [...(hits[si] ?? [])].sort((a, b) => a - b);
    let start = 0;
    while (start < positions.length) {
      let end = start;
      while (positions[end + 1] === (positions[end] ?? 0) + 1) end++;
      const first = positions[start] ?? 0;
      const last = positions[end] ?? 0;
      overlaps.push({
        where: seg.where,
        excerpt: seg.text.slice(first, last + window).slice(0, EXCERPT_MAX),
        length: last - first + window,
        reference: reference.name,
      });
      start = end + 1;
    }
  });
  return overlaps;
}
