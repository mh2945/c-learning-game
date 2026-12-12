import { expect, test, type Page } from '@playwright/test';
import { RUN_TIMEOUT_MS, COMPILER_TIMEOUT_MS, loadBundle, mapNodeButton, openFromMap, programPrinting, screenTitle, writeProgram } from './helpers.ts';

const bundle = loadBundle();
const FIRST_LESSON = 'c01-lesson-first-program';
const STALE = '다른 탭에서 게임이 이어졌습니다';

async function newGame(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: '새로 시작하기', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '이름 정하기' });
  await dialog.getByRole('textbox', { name: '이름' }).fill('견습생');
  await dialog.getByRole('radio', { name: '무당', exact: true }).click();
  await dialog.getByRole('button', { name: '시작하기', exact: true }).click();
  await page.getByRole('button', { name: '건너뛰기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('지도');
}

test('keeps one game between two tabs: the one left behind stops, and can take it over', async ({ page, context }) => {
  await newGame(page);
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: '이어서 하기', exact: true }).click();
  await openFromMap(other, bundle, FIRST_LESSON);
  await other.getByRole('button', { name: /^(퀴즈로 확인하기|완료하고 지도로)$/ }).click();

  const dialog = page.getByRole('dialog', { name: STALE });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '이 탭에서 계속하기', exact: true }).click();
  await expect(dialog).toBeHidden();
  // The lesson read in the other tab is done here too.
  await expect(mapNodeButton(page, bundle, FIRST_LESSON)).toHaveAccessibleName(/완료$/);
});

test('records a mission passed while the learner was already back on the map', async ({ page }) => {
  await newGame(page);
  const mission = bundle.missions['c01-m-intro'];
  const expected = mission?.tests[0]?.expected;
  if (expected === undefined) throw new Error('c01-m-intro has no test');
  type DebugWindow = { __clg: { store: { update(fn: (save: never) => unknown): unknown; openNode(id: string): boolean } } };
  await page.evaluate(() => {
    const { store } = (window as unknown as DebugWindow).__clg;
    store.update((save: { progress: object }) => ({
      ...save,
      progress: { ...save.progress, completedNodes: ['c01-lesson-first-program', 'c01-quiz-print'] },
    }));
    store.openNode('c01-mission-intro');
  });
  const submit = page.getByRole('button', { name: '제출하기', exact: true });
  await expect(submit).toBeEnabled({ timeout: COMPILER_TIMEOUT_MS });
  await writeProgram(page, programPrinting(expected));
  await submit.click();
  await page.getByRole('button', { name: '지도로', exact: true }).first().click();
  await expect(screenTitle(page)).toHaveText('지도');
  await expect(mapNodeButton(page, bundle, 'c01-mission-intro')).toHaveAccessibleName(/완료$/, { timeout: RUN_TIMEOUT_MS });
});
