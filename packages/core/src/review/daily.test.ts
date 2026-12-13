import { it, expect } from 'vitest';
import { buildDailyQuest } from './daily.ts';
import type { ReviewCard } from './leitner.ts';
const T = '2026-12-06';
const card = (n: number, due: string): ReviewCard => ({ templateId: `c01-q-t${n}`, box: 1, due });
const elig = (n: number, concept: string) => ({ templateId: `c01-q-t${n}`, concepts: [concept] });
it('caps at 10 due cards, earliest due first', () => {
  const cards = Array.from({ length: 12 }, (_, i) => card(i, `2026-12-0${(i % 6) + 1}`));
  const eligible = Array.from({ length: 12 }, (_, i) => elig(i, 'c01.a'));
  const q = buildDailyQuest({ today: T, cards, eligible, mastery: {} });
  expect(q).toHaveLength(10);
  expect(q[0]).toBe('c01-q-t0');
});
it('asks what was answered wrong first, then what is latest for its gap', () => {
  const boxed = (n: number, box: ReviewCard['box'], due: string): ReviewCard => ({ ...card(n, due), box });
  const cards = [
    boxed(1, 5, '2026-11-26'), // ten days late for a gap of sixty
    boxed(2, 2, '2026-12-03'), // three days late for a gap of three
    boxed(3, 4, '2026-11-29'), // seven days late for a gap of twenty-one
    boxed(4, 1, T), // answered wrong yesterday
  ];
  const q = buildDailyQuest({ today: T, cards, eligible: [1, 2, 3, 4].map((n) => elig(n, 'c01.a')), mastery: {}, max: 4 });
  expect(q).toEqual(['c01-q-t4', 'c01-q-t2', 'c01-q-t3', 'c01-q-t1']);
});
it('skips cards whose template is not eligible (stale save)', () => {
  const q = buildDailyQuest({ today: T, cards: [card(99, T)], eligible: [elig(1, 'c01.a')], mastery: {} });
  expect(q).toEqual(['c01-q-t1']);
});
it('fills with lowest-mastery concepts, no duplicates', () => {
  const q = buildDailyQuest({ today: T, cards: [card(1, T)], max: 3,
    eligible: [elig(1, 'c01.a'), elig(2, 'c01.a'), elig(3, 'c01.b'), elig(4, 'c01.b')],
    mastery: { 'c01.a': 80, 'c01.b': 10 } });
  expect(q).toEqual(['c01-q-t1', 'c01-q-t3', 'c01-q-t4']);
});
