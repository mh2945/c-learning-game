import { expect, test, type Page } from '@playwright/test';
import {
  answerCurrentQuestion,
  answerQuestion,
  COMPILER_TIMEOUT_MS,
  expectWholeCode,
  loadBundle,
  openDoneBoss,
  screenTitle,
  type DebugWindow,
} from './helpers.ts';

// Playwright hides scrollbars; a learner's window has them, and a question long enough to bring one must not
// move the stage either.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const bundle = loadBundle();
const BOSS_NODE = 'c06-boss-node';
const FIGHTS = 5;

/**
 * Two-column windows, from the narrowest to an ultrawide one that is wide but not tall. 1208 and 1896 are where
 * the stage takes its 2x and its 3x: the step page is at its narrowest beside them.
 */
const WINDOWS = [
  { width: 1024, height: 768 },
  { width: 1208, height: 700 },
  { width: 1280, height: 720 },
  { width: 1366, height: 650 },
  { width: 1440, height: 900 },
  { width: 1896, height: 900 },
  { width: 1920, height: 950 },
  { width: 3440, height: 1300 },
];

/**
 * Where the stage's canvas is on the screen. It takes its size in the first frame after a change, before that frame
 * is drawn: on a slow machine a box read sooner is one that nobody sees.
 */
async function canvasBox(page: Page) {
  await page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));
  return page.locator('.battle-stage__canvas').boundingBox();
}

for (const size of WINDOWS) {
  test(`the stage keeps its place through a fight at ${size.width}x${size.height}, all of it in view`, async ({ page }) => {
    await page.setViewportSize(size);
    const open = await openDoneBoss(page, bundle, BOSS_NODE);
    const attack = page.getByRole('button', { name: '기본 공격', exact: true });

    const place = await canvasBox(page);
    if (place === null) throw new Error('the stage canvas has no box');
    expect(place.y + place.height, 'the stage runs past the bottom of the window').toBeLessThanOrEqual(size.height);
    // Between two screen pixels the stage's own pixels would come out uneven.
    expect([place.x, place.y].every(Number.isInteger), `the stage is at (${place.x}, ${place.y})`).toBe(true);

    for (let i = 0; i < FIGHTS; i++) {
      await attack.click();
      await expectWholeCode(page);
      expect(await canvasBox(page), 'a question moved the stage').toEqual(place);
      // The blow plays while the answered question is still open.
      await answerQuestion(page, bundle);
      expect(await canvasBox(page), 'an answer moved the stage').toEqual(place);
      const newest = await page.locator('.battle-log__line').first().boundingBox();
      if (newest === null) throw new Error('the newest line of the log has no box');
      expect(newest.y + newest.height, "the log's newest line is below the window").toBeLessThanOrEqual(size.height);
      await page.getByRole('button', { name: '전투로', exact: true }).click();
      await expect(attack).toBeVisible();
      expect(await canvasBox(page), 'putting the question away moved the stage').toEqual(place);
      // Each fight draws its questions again.
      await page.evaluate(() => (window as unknown as DebugWindow).__clg.store.go({ name: 'map' }));
      await expect(screenTitle(page)).toHaveText('지도');
      expect(await open()).toBe(true);
    }

    // The step page longer than any window, whatever questions were drawn: the page scrolls, the stage does not.
    await page.locator('.battle-side').evaluate((side) => {
      side.style.minHeight = '3000px';
    });
    const scrollbar = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth);
    expect(scrollbar, 'this browser shows no scrollbar, so none can be seen to move the stage').toBeGreaterThan(0);
    expect(await canvasBox(page), 'the scrollbar moved the stage').toEqual(place);
    for (const top of [40, 300, 1500]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      expect(await page.evaluate(() => window.scrollY)).toBe(top);
      expect(await canvasBox(page), `scrolling to ${top}px moved the stage`).toEqual(place);
    }
  });
}

/** Earns the focus a finisher costs, then starts casting. */
async function startCasting(page: Page): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: '기본 공격', exact: true }).click();
    await answerCurrentQuestion(page, bundle);
  }
  const finisher = page.getByRole('button', { name: '필살기', exact: true });
  await expect(finisher).not.toHaveAttribute('aria-disabled', 'true', { timeout: COMPILER_TIMEOUT_MS });
  await finisher.click();
  await expect(page.locator('.battle[data-phase="casting"]')).toBeVisible();
}

/** 56 columns of code, the most a finisher's starter has, show in the editor without scrolling it. */
async function expectRoomForCode(page: Page): Promise<void> {
  await page.locator('.cm-content').focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('x'.repeat(56));
  const { shown, needed } = await page.locator('.cm-scroller').evaluate((el) => ({ shown: el.clientWidth, needed: el.scrollWidth }));
  expect(needed, '56 columns do not fit the editor').toBeLessThanOrEqual(shown);
}

test('the stage keeps its place through a cast too, where the window has room for both', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 950 });
  await openDoneBoss(page, bundle, BOSS_NODE);
  const place = await canvasBox(page);
  await startCasting(page);
  expect(await canvasBox(page)).toEqual(place);
  await expectRoomForCode(page);
});

test('in a narrower window the stage gives way to the editor, and comes back after the cast', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDoneBoss(page, bundle, BOSS_NODE);
  const place = await canvasBox(page);
  expect(place?.width).toBe(640);
  await startCasting(page);
  expect((await canvasBox(page))?.width).toBe(320);
  await expectRoomForCode(page);
  await page.getByRole('button', { name: '시전 취소', exact: true }).click();
  await expect(page.locator('.battle[data-phase="choose"]')).toBeVisible();
  expect(await canvasBox(page)).toEqual(place);
});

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
