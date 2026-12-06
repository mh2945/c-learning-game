import { it, expect } from 'vitest';
import { completeDay, displayStreak, INITIAL_STREAK, type StreakState } from './streak.ts';
it('counts consecutive days, ignores same day', () => {
  const d1 = completeDay(INITIAL_STREAK, '2026-12-06');
  expect(d1).toMatchObject({ count: 1, best: 1, lastCompleted: '2026-12-06' });
  expect(completeDay(d1, '2026-12-06')).toEqual(d1);
  expect(completeDay(d1, '2026-12-07').count).toBe(2);
});
it('a missed day resets without shield', () => {
  const s: StreakState = { count: 3, best: 3, lastCompleted: '2026-12-06', shields: 0 };
  expect(completeDay(s, '2026-12-08')).toMatchObject({ count: 1, best: 3 });
});
it('7-day streak grants one shield which covers one missed day', () => {
  let s = INITIAL_STREAK;
  for (let d = 1; d <= 7; d++) s = completeDay(s, `2026-12-0${d}`);
  expect(s).toMatchObject({ count: 7, shields: 1 });
  s = completeDay(s, '2026-12-09');
  expect(s).toMatchObject({ count: 8, shields: 0 });
});
it('clock going backwards changes nothing', () => {
  const s: StreakState = { count: 4, best: 4, lastCompleted: '2026-12-06', shields: 0 };
  expect(completeDay(s, '2026-12-01')).toEqual(s);
});
it('displayStreak', () => {
  const s: StreakState = { count: 5, best: 5, lastCompleted: '2026-12-06', shields: 0 };
  expect(displayStreak(s, '2026-12-07')).toBe(5);
  expect(displayStreak(s, '2026-12-08')).toBe(0);
  expect(displayStreak({ ...s, shields: 1 }, '2026-12-08')).toBe(5);
});
it('INITIAL_STREAK is frozen and typed readonly', () => {
  expect(Object.isFrozen(INITIAL_STREAK)).toBe(true);
  // @ts-expect-error INITIAL_STREAK is Readonly<StreakState>
  expect(() => { INITIAL_STREAK.count = 5; }).toThrow(TypeError);
  expect(completeDay(INITIAL_STREAK, '2026-12-06')).toMatchObject({ count: 1, best: 1 });
});
