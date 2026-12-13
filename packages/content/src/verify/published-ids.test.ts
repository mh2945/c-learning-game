import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseSave } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { loadContent } from '../source/load.ts';

// A save names content by id, so an id a player may hold can never be renamed or removed (design §8.1).
// The version 2 save finished chapters 1-6 with every question and mission, so it holds every id of them.
const { content } = loadContent(fileURLToPath(new URL('../../../../books/c/chapters', import.meta.url)));
const { chapters, templates, missions, bosses } = content;
const rewards = Object.values(bosses).map((b) => b.value.reward);

const known = {
  chapters: new Set<string>(chapters.map((c) => c.chapter.id)),
  concepts: new Set<string>(chapters.flatMap((c) => c.chapter.concepts.map((x) => x.id))),
  nodes: new Set<string>(chapters.flatMap((c) => c.chapter.nodes.map((n) => n.id))),
  templates: new Set<string>(Object.keys(templates)),
  missions: new Set<string>(Object.keys(missions)),
  // A boss may rename its title and keep the old name as an alias.
  titles: new Set<string>(rewards.flatMap((r) => [...(r.title === null ? [] : [r.title]), ...r.titleAliases])),
  cosmetics: new Set<string>(rewards.flatMap((r) => (r.cosmetic === null ? [] : [r.cosmetic]))),
};

function idsIn(version: number): Record<keyof typeof known, string[]> {
  const file = new URL(`../../../core/src/save/fixtures/save-v${version}.json`, import.meta.url);
  const r = parseSave(readFileSync(file, 'utf8'));
  if (!r.ok) throw new Error(r.error);
  const { player, progress, review } = r.save;
  return {
    chapters: progress.seenPrologues,
    concepts: Object.keys(progress.mastery),
    nodes: progress.completedNodes,
    templates: [...Object.keys(review.cards), ...Object.keys(progress.quizHistory.seen), ...(review.quest?.templateIds ?? [])],
    missions: [...Object.keys(progress.missionHints), ...progress.cleanMissions],
    titles: player.titles,
    cosmetics: player.cosmetics,
  };
}

describe('ids a player may hold', () => {
  it.each([1, 2])('the content still has every id in a version %i save', (version) => {
    const held = idsIn(version);
    for (const kind of Object.keys(known) as (keyof typeof known)[]) {
      expect(held[kind].filter((id) => !known[kind].has(id)), kind).toEqual([]);
    }
  });

  it('the version 2 save holds every id of chapters 1-6', () => {
    const held = idsIn(2);
    expect(held.chapters).toHaveLength(6);
    expect(held.nodes).toHaveLength(45);
    expect(new Set(held.templates).size).toBe(104);
    expect(new Set(held.missions).size).toBe(19);
    expect(held.concepts).toHaveLength(30);
    expect(held.titles).toHaveLength(6);
  });
});
