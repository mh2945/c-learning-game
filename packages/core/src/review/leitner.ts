import type { TemplateId } from '../schema/ids.ts';
import { addDays, type LocalDate } from './dates.ts';

/**
 * Days until a card comes back, per box. The gaps are long because all 22 chapters leave about 230 cards:
 * with a last gap of 14 days they asked for far more than one daily quest holds (see pace.test.ts).
 */
export const LEITNER_INTERVALS = [1, 3, 7, 21, 60] as const;
export type Box = 1 | 2 | 3 | 4 | 5;

export interface ReviewCard {
  templateId: TemplateId;
  box: Box;
  due: LocalDate;
}

/** Applies an answer; a missing card is treated as being in box 1. */
export function scheduleAnswer(
  card: ReviewCard | undefined,
  templateId: TemplateId,
  correct: boolean,
  today: LocalDate,
): ReviewCard {
  const current: Box = card?.box ?? 1;
  const box: Box = correct ? (Math.min(current + 1, 5) as Box) : 1;
  return { templateId, box, due: addDays(today, LEITNER_INTERVALS[box - 1]!) };
}

export function isDue(card: ReviewCard, today: LocalDate): boolean {
  return card.due <= today;
}
