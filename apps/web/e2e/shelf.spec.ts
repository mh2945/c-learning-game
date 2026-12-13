import { fixedClock, newSave, chaptersOf } from '@clg/core';
import { expect, test } from '@playwright/test';
import { loadBundle, screenTitle } from './helpers.ts';

const bundle = loadBundle();
const SAVE_KEY = 'clg:save';

/** A save from before there were realms: every chapter of C done. */
const save = newSave('견습생', 'magyo', fixedClock('2026-12-07T09:00:00'));
const mastered = {
  ...save,
  progress: {
    ...save.progress,
    completedNodes: chaptersOf(bundle, 'c').flatMap((c) => c.nodes.map((n) => n.id)),
    seenPrologues: bundle.chapters.map((c) => c.id),
  },
};

for (const [width, height] of [[1280, 800], [390, 844]] as const) {
  test(`the shelf is reached and left by keyboard, and fits ${width}px`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(mastered)] as const);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.getByRole('button', { name: '이어서 하기', exact: true }).press('Enter');
    await page.getByRole('button', { name: '책 고르기', exact: true }).press('Enter');
    await expect(screenTitle(page)).toHaveText('만권루');
    await expect(screenTitle(page)).toBeFocused();

    // All 22 chapters were done before realms existed: the first realm is there at once.
    await expect(page.getByRole('region', { name: '경지' })).toContainText('경지: 일류');
    const book = page.getByRole('listitem', { name: 'C언어 비급서' });
    await expect(book).toContainText('대성');
    await expect(book).toContainText('22장 중 22장 완료');
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sideways, 'pixels of sideways scroll').toBe(0);

    // From the title: back, settings, then the first book.
    for (let i = 0; i < 2; i++) await page.keyboard.press('Tab');
    await expect(book.getByRole('button', { name: 'C언어 비급서 펴기' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(screenTitle(page)).toHaveText('지도');
  });
}
