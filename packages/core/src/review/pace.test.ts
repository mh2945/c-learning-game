import { describe, expect, it } from 'vitest';
import { createRng } from '../rng.ts';
import type { TemplateId } from '../schema/ids.ts';
import { buildDailyQuest } from './daily.ts';
import { addDays, daysBetween } from './dates.ts';
import { isDue, scheduleAnswer, type ReviewCard } from './leitner.ts';

// The size of chapters 1 to 22: 45 quizzes that ask 5 of about 9 questions each.
const QUIZZES = 45;
const POOL = 9;
const SET = 5;
const DAYS = 240;

interface Pace {
  /** Days a question answered wrong waits past its day, on average and at worst. */
  wrongLate: number;
  wrongLatest: number;
  /** The same average for every due question. */
  late: number;
  /** Due questions left over on the last day. */
  left: number;
}

/** Finishes one quiz a day and the whole daily quest every day, then measures from day 61 on. */
function play(right: number, seed: number): Pace {
  const rng = createRng(seed);
  const cards = new Map<TemplateId, ReviewCard>();
  const eligible: { templateId: TemplateId; concepts: string[] }[] = [];
  const waits: number[] = [];
  const wrongWaits: number[] = [];
  let today = '2026-12-14';
  const answer = (id: TemplateId): void => {
    cards.set(id, scheduleAnswer(cards.get(id), id, rng.next() < right, today));
  };
  for (let day = 1; day <= DAYS; day++) {
    for (const id of buildDailyQuest({ today, cards: [...cards.values()], eligible, mastery: {} })) {
      const card = cards.get(id);
      if (day > 60 && card !== undefined && isDue(card, today)) {
        const wait = daysBetween(card.due, today);
        waits.push(wait);
        if (card.box === 1) wrongWaits.push(wait);
      }
      answer(id);
    }
    if (day <= QUIZZES) {
      const ids = Array.from({ length: POOL }, (_, i) => `c01-q-n${day}-${i}`);
      for (const templateId of ids) eligible.push({ templateId, concepts: [`c01.n${day}`] });
      for (const id of ids.slice(0, SET)) answer(id);
    }
    today = addDays(today, 1);
  }
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  return {
    wrongLate: mean(wrongWaits),
    wrongLatest: Math.max(0, ...wrongWaits),
    late: mean(waits),
    left: [...cards.values()].filter((c) => isDue(c, today)).length,
  };
}

describe('reviews over months, with all 22 chapters', () => {
  it.each([0.75, 0.85])('bring a wrong question back the next day when %d of the answers are right', (right) => {
    for (const seed of [1, 2, 3]) {
      const pace = play(right, seed);
      expect(pace.wrongLate, JSON.stringify(pace)).toBeLessThan(0.5);
      expect(pace.wrongLatest, JSON.stringify(pace)).toBeLessThanOrEqual(2);
      expect(pace.late, JSON.stringify(pace)).toBeLessThan(10);
    }
  });
});
