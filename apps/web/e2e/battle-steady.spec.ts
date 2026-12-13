import { expect, test } from '@playwright/test';
import { answerQuestion, expectWholeCode, loadBundle, openDoneBoss, screenTitle, type DebugWindow } from './helpers.ts';

// Playwright hides scrollbars; a learner's window has them, and a question long enough to bring one must not
// move the stage either.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const bundle = loadBundle();
const BOSS_NODE = 'c06-boss-node';
const FIGHTS = 5;

/** Two-column windows, from the narrowest to an ultrawide one that is wide but not tall. */
const WINDOWS = [
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 950 },
  { width: 3440, height: 1300 },
];

for (const size of WINDOWS) {
  test(`the stage keeps its place through a fight at ${size.width}x${size.height}, all of it in view`, async ({ page }) => {
    await page.setViewportSize(size);
    const open = await openDoneBoss(page, bundle, BOSS_NODE);
    const canvas = page.locator('.battle-stage__canvas');
    const attack = page.getByRole('button', { name: '기본 공격', exact: true });

    const place = await canvas.boundingBox();
    if (place === null) throw new Error('the stage canvas has no box');
    expect(place.y + place.height, 'the stage runs past the bottom of the window').toBeLessThanOrEqual(size.height);
    // Between two screen pixels the stage's own pixels would come out uneven.
    expect([place.x, place.y].every(Number.isInteger), `the stage is at (${place.x}, ${place.y})`).toBe(true);

    for (let i = 0; i < FIGHTS; i++) {
      await attack.click();
      await expectWholeCode(page);
      expect(await canvas.boundingBox(), 'a question moved the stage').toEqual(place);
      // The blow plays while the answered question is still open.
      await answerQuestion(page, bundle);
      expect(await canvas.boundingBox(), 'an answer moved the stage').toEqual(place);
      const newest = await page.locator('.battle-log__line').first().boundingBox();
      if (newest === null) throw new Error('the newest line of the log has no box');
      expect(newest.y + newest.height, "the log's newest line is below the window").toBeLessThanOrEqual(size.height);
      await page.getByRole('button', { name: '전투로', exact: true }).click();
      await expect(attack).toBeVisible();
      expect(await canvas.boundingBox(), 'putting the question away moved the stage').toEqual(place);
      // Each fight draws its questions again.
      await page.evaluate(() => (window as unknown as DebugWindow).__clg.store.go({ name: 'map' }));
      await expect(screenTitle(page)).toHaveText('지도');
      expect(await open()).toBe(true);
    }
  });
}

test('a window wider than a battle needs has it in the middle', async ({ page }) => {
  await page.setViewportSize({ width: 3440, height: 1300 });
  await openDoneBoss(page, bundle, BOSS_NODE);
  const stage = await page.locator('.battle-stage').boundingBox();
  const side = await page.locator('.battle-side').boundingBox();
  const bar = await page.locator('.topbar').boundingBox();
  if (stage === null || side === null || bar === null) throw new Error('a part of the battle has no box');
  const [left, right] = [stage.x - bar.x, bar.x + bar.width - (side.x + side.width)];
  expect(Math.abs(left - right), `${left}px at the left, ${right}px at the right`).toBeLessThanOrEqual(2);
});
