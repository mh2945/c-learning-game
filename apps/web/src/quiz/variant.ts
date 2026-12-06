import type { QuizItem, QuizTemplate, QuizVariant } from '@clg/core';

/** The variant an item asks. An index the template does not have falls back to its first variant. */
export function variantOf(template: QuizTemplate, item: QuizItem): QuizVariant {
  const variant = template.variants[item.variantIndex] ?? template.variants[0];
  // The content schema requires at least one variant per template.
  if (variant === undefined) throw new RangeError(`template ${template.id} has no variants`);
  return variant;
}

export interface DisplayOption {
  label: string;
  /** The option's index in the variant (what `variant.answer` counts), for `data-original-index`. */
  originalIndex: number;
}

/**
 * The options of a multiple-choice or fill-blank variant in screen order (`item.optionOrder`, which
 * maps screen position to original index), so a choice's screen position is what `gradeAnswer` takes.
 * Other question types have no options. An item without an order shows the options as written.
 */
export function displayOptions(variant: QuizVariant, item: QuizItem): DisplayOption[] {
  if (variant.type !== 'mcq' && variant.type !== 'fill-blank') return [];
  const order = item.optionOrder ?? variant.options.map((_, i) => i);
  return order.map((originalIndex) => ({ label: variant.options[originalIndex] ?? '', originalIndex }));
}

/** Text with its invisible characters drawn: space `·`, tab `→`, line feed `↵`. */
export function showWhitespace(text: string): string {
  return text.replaceAll(' ', '·').replaceAll('\t', '→').replaceAll('\n', '↵');
}
