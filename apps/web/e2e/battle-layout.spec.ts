import { allNodes, fixedClock, newSave, type SaveData } from '@clg/core';
import { expect, test } from '@playwright/test';
import { expectClearHud, expectWholeCode, loadBundle, nodeOf, screenTitle } from './helpers.ts';

type DebugWindow = { __clg: { store: { openNode(nodeId: string): boolean; go(screen: { name: 'map' }): void } } };

const bundle = loadBundle();
const SAVE_KEY = 'clg:save';
/** The boss with the widest plate: the longest name and the most health. */
const BOSS_NODE = 'c06-boss-node';
/** As long as a name may be, every letter a wide one. */
const LONGEST_NAME = '가나다라마바사아자차카타파하거너더러머버';
const QUESTIONS = 5;

/** A save that has done everything, so any boss can be fought. */
function doneSave(): SaveData {
  const save = newSave(LONGEST_NAME, 'mudang', fixedClock('2026-12-07T09:00:00'));
  return {
    ...save,
    progress: {
      ...save.progress,
      completedNodes: allNodes(bundle).map((n) => n.id),
      seenPrologues: bundle.chapters.map((c) => c.id),
    },
  };
}

test('a battle shows its plates and its questions whole at any width', async ({ page }) => {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(doneSave())] as const);
  await page.goto('/');
  await page.getByRole('button', { name: '이어서 하기', exact: true }).click();
  const open = (id: string): Promise<boolean> =>
    page.evaluate((nodeId) => (window as unknown as DebugWindow).__clg.store.openNode(nodeId), id);

  expect(await open(BOSS_NODE)).toBe(true);
  await expect(screenTitle(page)).toHaveText(nodeOf(bundle, BOSS_NODE).title);
  for (const width of [390, 900, 1024, 1280, 1440]) await expectClearHud(page, { width, height: 800 });

  const attack = page.getByRole('button', { name: '기본 공격', exact: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  for (let i = 0; i < QUESTIONS; i++) {
    await attack.click();
    await expectWholeCode(page);
    await expectClearHud(page, { width: 1440, height: 900 });
    // Each fight draws its questions again.
    await page.evaluate(() => (window as unknown as DebugWindow).__clg.store.go({ name: 'map' }));
    await expect(screenTitle(page)).toHaveText('지도');
    expect(await open(BOSS_NODE)).toBe(true);
  }
});
