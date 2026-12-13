import type { ConceptId, TemplateId } from '../schema/ids.ts';
import { daysBetween, type LocalDate } from './dates.ts';
import { LEITNER_INTERVALS, isDue, type ReviewCard } from './leitner.ts';

export const DAILY_QUEST_MAX = 10;

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** How late a due card is, measured against its gap: one day matters more to a three-day card than to a sixty-day one. */
const lateness = (card: ReviewCard, today: LocalDate): number =>
  daysBetween(card.due, today) / LEITNER_INTERVALS[card.box - 1]!;

/** Questions answered wrong come first, then the due ones that are latest for their gap, then weak concepts. */
export function buildDailyQuest(input: {
  today: LocalDate;
  cards: readonly ReviewCard[];
  eligible: readonly { templateId: TemplateId; concepts: readonly ConceptId[] }[];
  mastery: Readonly<Record<ConceptId, number>>;
  max?: number;
}): TemplateId[] {
  const max = input.max ?? DAILY_QUEST_MAX;
  const eligibleIds = new Set(input.eligible.map((e) => e.templateId));

  const due = input.cards
    .filter((c) => eligibleIds.has(c.templateId) && isDue(c, input.today))
    .sort(
      (a, b) =>
        Number(b.box === 1) - Number(a.box === 1) ||
        lateness(b, input.today) - lateness(a, input.today) ||
        a.box - b.box ||
        cmp(a.templateId, b.templateId),
    );

  const picked: TemplateId[] = [];
  const seen = new Set<TemplateId>();
  for (const c of due) {
    if (picked.length >= max) break;
    if (seen.has(c.templateId)) continue;
    seen.add(c.templateId);
    picked.push(c.templateId);
  }
  if (picked.length >= max) return picked;

  const score = (concepts: readonly ConceptId[]): number =>
    concepts.length === 0 ? 0 : Math.min(...concepts.map((id) => input.mastery[id] ?? 0));
  const rest = input.eligible
    .filter((e) => !seen.has(e.templateId))
    .map((e) => ({ id: e.templateId, score: score(e.concepts) }))
    .sort((a, b) => a.score - b.score || cmp(a.id, b.id));
  for (const r of rest) {
    if (picked.length >= max) break;
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    picked.push(r.id);
  }
  return picked;
}
