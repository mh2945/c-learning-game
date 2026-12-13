import { it, expect } from 'vitest';
import fc from 'fast-check';
import { scheduleAnswer, LEITNER_INTERVALS, isDue, type Box } from './leitner.ts';
const T = '2026-12-06';
it('new card', () => {
  expect(scheduleAnswer(undefined, 'c01-q-a', false, T)).toEqual({ templateId: 'c01-q-a', box: 1, due: '2026-12-07' });
  expect(scheduleAnswer(undefined, 'c01-q-a', true, T)).toEqual({ templateId: 'c01-q-a', box: 2, due: '2026-12-09' });
});
it('box 5 stays at 5 on correct; wrong drops to 1', () => {
  expect(scheduleAnswer({ templateId: 'c01-q-a', box: 5, due: T }, 'c01-q-a', true, T).due).toBe('2027-02-04');
  expect(scheduleAnswer({ templateId: 'c01-q-a', box: 3, due: T }, 'c01-q-a', false, T)).toMatchObject({ box: 1, due: '2026-12-07' });
});
it('correct never shortens the interval', () => {
  fc.assert(fc.property(fc.constantFrom<Box>(1, 2, 3, 4, 5), (box) => {
    const next = scheduleAnswer({ templateId: 'c01-q-a', box, due: T }, 'c01-q-a', true, T);
    return LEITNER_INTERVALS[next.box - 1]! >= LEITNER_INTERVALS[box - 1]!;
  }));
});
it('isDue', () => {
  expect(isDue({ templateId: 'c01-q-a', box: 1, due: T }, T)).toBe(true);
  expect(isDue({ templateId: 'c01-q-a', box: 1, due: '2026-12-07' }, T)).toBe(false);
});
