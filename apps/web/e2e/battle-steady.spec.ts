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

/** Resolves once a frame with every change so far has been drawn. */
async function drawnFrame(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));
}

/**
 * Where the stage's canvas is on the screen. It takes its size in the first frame after a change, before that frame
 * is drawn: on a slow machine a box read sooner is one that nobody sees.
 */
async function canvasBox(page: Page) {
  await drawnFrame(page);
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

/** One-column windows: half of a wide screen, a small laptop's browser, a tablet held upright and a phone. */
const NARROW = [
  { width: 1023, height: 768 },
  { width: 960, height: 1040 },
  { width: 768, height: 1024 },
  { width: 640, height: 720 },
  { width: 390, height: 844 },
];

for (const size of NARROW) {
  test(`in one column at ${size.width}x${size.height} the stage stays in view over the question and its answer`, async ({ page }) => {
    await page.setViewportSize(size);
    const open = await openDoneBoss(page, bundle, BOSS_NODE);
    const attack = page.getByRole('button', { name: '기본 공격', exact: true });

    const place = await canvasBox(page);
    if (place === null) throw new Error('the stage canvas has no box');
    const plate = async () => {
      const box = await page.locator('.battle-stage').boundingBox();
      if (box === null) throw new Error('the stage has no box');
      return box;
    };
    /** Something to press that has just been given the focus: all of it under the stage, and in the window. */
    const expectClear = async (name: string) => {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      if (box === null) throw new Error(`${name} has no box`);
      const stage = await plate();
      expect(box.y, `the stage covers ${name}`).toBeGreaterThanOrEqual(stage.y + stage.height);
      expect(box.y + box.height, `${name} is below the window`).toBeLessThanOrEqual(size.height);
    };
    // Half of the window, at the least, is for reading.
    const first = await plate();
    expect(first.y + first.height, 'the stage leaves too little room for the question').toBeLessThanOrEqual(size.height / 2);

    for (let i = 0; i < FIGHTS; i++) {
      await attack.click();
      expect(await canvasBox(page), 'a question moved the stage').toEqual(place);
      await answerQuestion(page, bundle);
      expect(await canvasBox(page), 'an answer moved the stage').toEqual(place);
      await expectClear('전투로');
      await page.getByRole('button', { name: '전투로', exact: true }).click();
      await expect(attack).toBeVisible();
      expect(await canvasBox(page), 'putting the question away moved the stage').toEqual(place);
      await expectClear('기본 공격');
      // Each fight draws its questions again.
      await page.evaluate(() => (window as unknown as DebugWindow).__clg.store.go({ name: 'map' }));
      await expect(screenTitle(page)).toHaveText('지도');
      expect(await open()).toBe(true);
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

test('in one column the line being written never goes under the stage', async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 768 });
  await openDoneBoss(page, bundle, BOSS_NODE);
  await startCasting(page);
  await page.locator('.cm-content').focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(Array.from({ length: 40 }, (_, i) => `// ${i + 1}`).join('\n'));
  for (let line = 39; line >= 1; line--) {
    await page.keyboard.press('ArrowUp');
    // The editor scrolls in the frame after the key.
    await drawnFrame(page);
    const [cursor, stage] = await page.evaluate(() => {
      const at = getSelection()?.focusNode;
      const written = (at instanceof Element ? at : at?.parentElement)?.closest('.cm-line');
      return [written?.getBoundingClientRect().top, document.querySelector('.battle-stage')?.getBoundingClientRect().bottom];
    });
    expect(cursor, `line ${line} is under the stage`).toBeGreaterThanOrEqual(stage ?? Infinity);
  }
});
