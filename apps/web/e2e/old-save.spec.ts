import { fixedClock, newSave } from '@clg/core';
import { expect, test } from '@playwright/test';
import { screenTitle } from './helpers.ts';

const SAVE_KEY = 'clg:save';
const OLD_TITLE = '첫 출력의 개척자';
const NEW_TITLE = '첫 초식의 개척자';

/** A version 1 save as the game stored it before factions: no `faction`, no `seenPrologues`, the old title worn. */
function versionOneSave(): string {
  const save = newSave('견습생', null, fixedClock('2026-12-07T09:00:00'));
  const { faction: _faction, ...player } = save.player;
  const { seenPrologues: _seen, ...progress } = save.progress;
  return JSON.stringify({
    ...save,
    schemaVersion: 1,
    player: { ...player, titles: [OLD_TITLE], equippedTitle: OLD_TITLE },
    progress,
  });
}

test('asks a save from before factions to choose one, and renames its old title', async ({ page }) => {
  const raw = versionOneSave();
  await page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [SAVE_KEY, raw] as const,
  );
  await page.goto('/');
  await page.getByRole('button', { name: '이어서 하기', exact: true }).click();

  const dialog = page.getByRole('dialog', { name: '문파를 고르십시오' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();

  await dialog.getByRole('radio', { name: '소림', exact: true }).click();
  await dialog.getByRole('button', { name: '이 문파로 수련하기', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(screenTitle(page)).toHaveText('지도');

  await page.getByRole('button', { name: '캐릭터', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('캐릭터');
  await expect(page.locator('.character-card__title')).toHaveText(NEW_TITLE);
  await expect(page.getByText(OLD_TITLE)).toHaveCount(0);

  // The hero's scarf and weapon reach past the body; on a phone they must not push the page sideways.
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `the character screen at ${width}px`).toBeLessThanOrEqual(0);
    for (const part of ['.character-proof', '.faction-shelf__books']) {
      const past = await page.locator(part).evaluate((el) => {
        const leaf = el.closest('.page');
        if (leaf === null) throw new Error('the part is on no page');
        return el.getBoundingClientRect().right - leaf.getBoundingClientRect().right;
      });
      expect(past, `${part} at ${width}px`).toBeLessThan(0);
    }
  }
});
