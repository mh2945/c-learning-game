import { fixedClock, newSave, type SaveData } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { makeTestBundle } from '../test/fixture-bundle.ts';
import { conceptName, statusOf } from './selectors.ts';

function saveWith(completedNodes: string[]): SaveData {
  const save = newSave('견습생', fixedClock('2026-12-06T09:00:00.000Z'));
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
