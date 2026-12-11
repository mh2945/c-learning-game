import { fixedClock, newSave, type SaveData } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { makeTestBundle } from '../test/fixture-bundle.ts';
import { conceptName, lockedReason, reviewLeft, statusesOf, statusOf } from './selectors.ts';

function saveWith(completedNodes: string[]): SaveData {
  const save = newSave('견습생', null, fixedClock('2026-12-06T09:00:00.000Z'));
  return { ...save, progress: { ...save.progress, completedNodes } };
}

describe('statusOf', () => {
  const bundle = makeTestBundle();

  it('opens the first lesson and locks what follows it', () => {
    const save = saveWith([]);
    expect(statusOf('c01-lesson-a', bundle, save)).toBe('open');
    expect(statusOf('c01-quiz-a', bundle, save)).toBe('locked');
    expect(statusOf('c02-lesson-a', bundle, save)).toBe('locked');
  });

  it('marks completed nodes done and opens their followers, across chapters', () => {
    const save = saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node']);
    expect(statusOf('c01-lesson-a', bundle, save)).toBe('done');
    expect(statusOf('c02-lesson-a', bundle, save)).toBe('open');
  });

  it('treats a node the bundle does not have as locked', () => {
    expect(statusOf('c09-nope', bundle, saveWith([]))).toBe('locked');
  });
});

describe('statusesOf', () => {
  const bundle = makeTestBundle();

  it('gives every node of the bundle the status statusOf gives it', () => {
    const save = saveWith(['c01-lesson-a']);
    const statuses = statusesOf(bundle, save);
    expect([...statuses.keys()]).toEqual(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node', 'c02-lesson-a']);
    for (const [id, status] of statuses) expect(status, id).toBe(statusOf(id, bundle, save));
  });
});

describe('lockedReason', () => {
  const bundle = makeTestBundle();

  it('names the unfinished requirements of a locked node', () => {
    expect(lockedReason('c01-quiz-a', bundle, saveWith([]))).toBe('먼저 끝낼 노드: 첫 출력');
  });

  it('names a requirement from another chapter', () => {
    expect(lockedReason('c02-lesson-a', bundle, saveWith(['c01-lesson-a']))).toBe('먼저 끝낼 노드: 글자좀 토벌');
  });

  it('lists only the requirements still unfinished, in the order the node gives them', () => {
    const twoNeeds = makeTestBundle();
    const c01 = twoNeeds.chapters[0];
    const mission = c01?.nodes[2];
    if (mission === undefined) throw new Error('fixture changed');
    mission.requires = ['c01-quiz-a', 'c01-lesson-a'];
    expect(lockedReason('c01-mission-a', twoNeeds, saveWith([]))).toBe('먼저 끝낼 노드: 출력 퀴즈, 첫 출력');
    expect(lockedReason('c01-mission-a', twoNeeds, saveWith(['c01-lesson-a']))).toBe('먼저 끝낼 노드: 출력 퀴즈');
  });

  it('is null for open and done nodes', () => {
    expect(lockedReason('c01-lesson-a', bundle, saveWith([]))).toBeNull();
    expect(lockedReason('c01-lesson-a', bundle, saveWith(['c01-lesson-a']))).toBeNull();
  });
});

describe('reviewLeft', () => {
  const bundle = makeTestBundle();
  const withQuest = (quest: SaveData['review']['quest']): SaveData => {
    const save = saveWith([]);
    return { ...save, review: { ...save.review, quest } };
  };

  it("counts today's unanswered questions", () => {
    const save = withQuest({ date: '2026-12-06', templateIds: ['c01-q-mcq', 'c01-q-fill'], answered: ['c01-q-fill'] });
    expect(reviewLeft(save, bundle, '2026-12-06')).toBe(1);
  });

  it("counts none for no quest or another day's quest", () => {
    expect(reviewLeft(withQuest(null), bundle, '2026-12-06')).toBe(0);
    const old = withQuest({ date: '2026-12-05', templateIds: ['c01-q-mcq'], answered: [] });
    expect(reviewLeft(old, bundle, '2026-12-06')).toBe(0);
  });

  it('skips questions whose template the content no longer has', () => {
    const save = withQuest({ date: '2026-12-06', templateIds: ['c01-q-mcq', 'c01-q-gone'], answered: [] });
    expect(reviewLeft(save, bundle, '2026-12-06')).toBe(1);
  });
});

describe('conceptName', () => {
  const bundle = makeTestBundle();

  it('finds a concept in any chapter', () => {
    expect(conceptName(bundle, 'c01.printf')).toBe('printf 출력');
    expect(conceptName(bundle, 'c02.var')).toBe('변수');
  });

  it('falls back to the id for a concept the bundle does not name', () => {
    expect(conceptName(bundle, 'c09.gone')).toBe('c09.gone');
  });
});
