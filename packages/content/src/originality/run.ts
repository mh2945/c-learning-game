import { basename } from 'node:path';
import { findOverlaps } from './match.ts';
import type { Overlap, TextUnit } from './match.ts';

export function runOriginality(opts: {
  units: readonly TextUnit[];
  pdfs: { found: string[]; missing: string[] };
  load: (pdf: string) => { text: string } | { unavailable: string };
  require: boolean;
}): { status: 'pass' | 'fail' | 'skipped'; overlaps: Overlap[]; warnings: string[]; exitCode: 0 | 1 } {
  const warnings = opts.pdfs.missing.map((name) => `참고 PDF를 찾을 수 없습니다: ${name}`);
  const overlaps: Overlap[] = [];
  let usable = 0;
  for (const pdf of opts.pdfs.found) {
    const name = basename(pdf);
    const loaded = opts.load(pdf);
    if ('unavailable' in loaded) {
      warnings.push(`참고 PDF를 쓸 수 없습니다: ${name} (${loaded.unavailable})`);
      continue;
    }
    usable++;
    overlaps.push(...findOverlaps(opts.units, { name, text: loaded.text }));
  }
  if (usable === 0) {
    warnings.push('참고 PDF를 쓸 수 없어 독창성 검사를 건너뜁니다');
    return { status: 'skipped', overlaps, warnings, exitCode: opts.require ? 1 : 0 };
  }
  if (overlaps.length > 0) return { status: 'fail', overlaps, warnings, exitCode: 1 };
  const partial = usable < opts.pdfs.found.length + opts.pdfs.missing.length;
  return { status: 'pass', overlaps, warnings, exitCode: opts.require && partial ? 1 : 0 };
}
