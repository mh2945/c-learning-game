import { expect, test } from '@playwright/test';
import { expectClearHud, expectWholeCode, loadBundle, openDoneBoss, screenTitle, type DebugWindow } from './helpers.ts';

const bundle = loadBundle();
/** The boss with the widest plate: the longest name and the most health. */
const BOSS_NODE = 'c06-boss-node';
const QUESTIONS = 5;

test('a battle shows its plates and its questions whole at any width', async ({ page }) => {
  const open = await openDoneBoss(page, bundle, BOSS_NODE);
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
    expect(await open()).toBe(true);
  }
});
