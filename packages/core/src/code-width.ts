import type { QuizVariant } from './schema/content.ts';

/** Characters the code face draws two columns wide: Hangul, CJK, full-width forms and the ellipsis. */
const WIDE = /[\u2026\u1100-\u115f\u3000-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/;
/** What the line numbers of a find-the-bug question take beside its code, in columns (at either code size). */
export const BUG_GUTTER_COLUMNS = 6;

/** How many columns of the code face the widest line of `code` takes. */
export function widestLine(code: string): number {
  return Math.max(...code.split('\n').map((line) => [...line].reduce((n, ch) => n + (WIDE.test(ch) ? 2 : 1), 0)));
}

/**
 * How many columns of the code face a question's code needs to show whole: its widest line, and the line
 * numbers where it has them. 0 for a question without code.
 */
export function codeColumns(variant: QuizVariant): number {
  if (variant.code === undefined || variant.code === '') return 0;
  return widestLine(variant.code) + (variant.type === 'find-bug' ? BUG_GUTTER_COLUMNS : 0);
}
