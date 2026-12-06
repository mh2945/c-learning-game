import { it, expect } from 'vitest';
import { toLocalDate, addDays, daysBetween } from './dates.ts';
it('local date at midnight boundary', () => {
  expect(toLocalDate(new Date(2026, 11, 6, 23, 59, 59))).toBe('2026-12-06');
  expect(toLocalDate(new Date(2026, 11, 7, 0, 0, 0))).toBe('2026-12-07');
});
it('addDays crosses year and leap day', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2026-12-06', -6)).toBe('2026-11-30');
});
it('daysBetween', () => {
  expect(daysBetween('2026-12-06', '2026-12-09')).toBe(3);
  expect(daysBetween('2026-12-09', '2026-12-06')).toBe(-3);
});
