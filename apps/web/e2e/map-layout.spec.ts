import { allNodes, fixedClock, newSave } from '@clg/core';
import { expect, test } from '@playwright/test';
import { loadBundle, screenTitle } from './helpers.ts';

const bundle = loadBundle();
const SAVE_KEY = 'clg:save';

test('the contents open every chapter, and its nodes fit the page at 1280px', async ({ page }) => {
  const save = newSave('견습생', 'sorim', fixedClock('2026-12-07T09:00:00'));
  const done = {
    ...save,
    progress: { ...save.progress, completedNodes: allNodes(bundle).map((n) => n.id), seenPrologues: bundle.chapters.map((c) => c.id) },
  };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(done)] as const);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: '이어서 하기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('지도');

  const contents = page.getByRole('navigation', { name: '차례' });
  await expect(contents.getByRole('listitem')).toHaveCount(bundle.chapters.length);
  for (const chapter of bundle.chapters) {
    const name = `${chapter.order}장 ${chapter.title}`;
    await contents.getByRole('button', { name }).click();
    await expect(page.getByRole('heading', { level: 2, name })).toBeFocused();
    const graph = page.getByRole('group', { name });
    await expect(graph.getByRole('button')).toHaveCount(chapter.nodes.length);
    const hidden = await page.locator('.map-graph__scroll').evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(hidden, `${name}: pixels of the graph out of sight`).toBe(0);
  }
});
