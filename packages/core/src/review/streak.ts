import { daysBetween, type LocalDate } from './dates.ts';

export interface StreakState {
  count: number;
  best: number;
  lastCompleted: LocalDate | null;
  shields: 0 | 1;
}

export const INITIAL_STREAK: Readonly<StreakState> = Object.freeze({
  count: 0,
  best: 0,
  lastCompleted: null,
  shields: 0,
});

/** Records a completed daily quest on `today`. */
export function completeDay(s: StreakState, today: LocalDate): StreakState {
  let count: number;
  let shields: 0 | 1 = s.shields;
  if (s.lastCompleted === null) {
    count = 1;
  } else {
    const d = daysBetween(s.lastCompleted, today);
    if (d <= 0) return s;
    if (d === 1) count = s.count + 1;
    else if (d === 2 && s.shields === 1) {
      shields = 0;
      count = s.count + 1;
    } else count = 1;
  }
  if (count % 7 === 0) shields = 1;
  return { count, best: Math.max(s.best, count), lastCompleted: today, shields };
}

/** The streak to show on `today` (0 once it has lapsed). */
export function displayStreak(s: StreakState, today: LocalDate): number {
  if (s.lastCompleted === null) return 0;
  const d = daysBetween(s.lastCompleted, today);
  if (d <= 1) return s.count;
  if (d === 2 && s.shields === 1) return s.count;
  return 0;
}
