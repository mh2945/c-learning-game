import { fixedClock, newSave, type SaveData } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { reviewLeft } from '../../state/selectors.ts';
import { makeTestBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER } from '../../test/render.tsx';
import { remainingTemplates, tomorrowCount } from './review-plan.ts';

const TODAY = '2026-12-06';
const bundle = makeTestBundle();

function saveWith(completedNodes: string[], quest: SaveData['review']['quest'] = null): SaveData {
  const save = newSave(TEST_PLAYER, null, fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes }, review: { ...save.review, quest } };
}

describe('remainingTemplates', () => {
  it('leaves out the questions already answered, in quest order, and agrees with the map count', () => {
    const save = saveWith(['c01-lesson-a', 'c01-quiz-a'], {
      date: TODAY,
      templateIds: ['c01-q-bug', 'c01-q-fill', 'c01-q-mcq'],
      answered: ['c01-q-fill'],
    });
    expect(remainingTemplates(save, bundle)).toEqual(['c01-q-bug', 'c01-q-mcq']);
    expect(reviewLeft(save, bundle, TODAY)).toBe(2);
  });

  it('leaves out templates the content no longer has', () => {
    const save = saveWith([], { date: TODAY, templateIds: ['c01-q-gone', 'c01-q-mcq'], answered: [] });
    expect(remainingTemplates(save, bundle)).toEqual(['c01-q-mcq']);
    expect(reviewLeft(save, bundle, TODAY)).toBe(1);
  });

  it('is empty without a quest, and once every question is answered', () => {
    expect(remainingTemplates(saveWith([]), bundle)).toEqual([]);
    const done = saveWith([], { date: TODAY, templateIds: ['c01-q-mcq'], answered: ['c01-q-mcq'] });
    expect(remainingTemplates(done, bundle)).toEqual([]);
  });
});

describe('tomorrowCount', () => {
  const now = fixedClock(TEST_NOW).now();

  it("counts tomorrow's questions once a quiz is passed", () => {
    const count = tomorrowCount(saveWith(['c01-lesson-a', 'c01-quiz-a']), bundle, now);
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBe(4);
  });

  it('counts none before any quiz is passed', () => {
    expect(tomorrowCount(saveWith(['c01-lesson-a']), bundle, now)).toBe(0);
  });
});
