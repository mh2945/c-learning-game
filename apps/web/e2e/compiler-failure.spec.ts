import type { SaveData } from '@clg/core';
import { expect, test, type BrowserContext, type Locator, type Page, type Route } from '@playwright/test';
import { COMPILER_TIMEOUT_MS, answerCurrentQuestion, loadBundle, openFromMap, screenTitle } from './helpers.ts';

const bundle = loadBundle();

/** The clang asset downloads (four wasm modules and the resource tar); a Vite content hash may follow the name. */
const CLANG_ASSET = /llvm[^/]*\.(wasm|tar)/;
/** The smallest of them, 787 bytes. */
const CORE4 = /\/llvm\.core4(?:-[\w-]+)?\.wasm(?:[?#]|$)/;

const NOT_LOADED = '컴파일러를 불러오지 못했습니다.';
const ONLY_CODING_LOCKED = '코딩 미션만 잠기고 레슨, 퀴즈, 복습은 그대로 할 수 있습니다.';
const CANNOT_RUN = '컴파일러를 불러오지 못해 실행할 수 없습니다.';

// `window` as the dev server and the e2e build expose it (src/debug-handle.ts).
interface DebugWindow {
  __clg: { store: { getState(): { save: SaveData | null }; replaceSave(save: SaveData): void } };
}

/**
 * Routes the compile worker's downloads of the clang assets to `handle`. Only `fetch` requests are the
 * downloads: the dev server also serves each asset's URL as a small module (`?import&url`), which is
 * part of the worker's code and passes untouched.
 */
async function routeClangDownloads(
  context: BrowserContext,
  pattern: RegExp,
  handle: (route: Route) => Promise<void>,
): Promise<void> {
  await context.route(pattern, (route) =>
    route.request().resourceType() === 'fetch' ? handle(route) : route.continue(),
  );
}

/** The compiler strip on the title page. */
const compilerBand = (page: Page): Locator => page.locator('.compiler-band');

async function expectLoadFailure(page: Page): Promise<void> {
  const band = compilerBand(page);
  await expect(band).toHaveAttribute('data-state', 'failed', { timeout: COMPILER_TIMEOUT_MS });
  await expect(band).toContainText(NOT_LOADED);
  await expect(band).toContainText(ONLY_CODING_LOCKED);
  await expect(band.getByRole('button', { name: '다시 시도', exact: true })).toBeVisible();
}

async function newGame(page: Page): Promise<void> {
  await page.getByRole('button', { name: '새로 시작하기', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '이름 정하기' });
  await dialog.getByRole('textbox', { name: '이름' }).fill('견습생');
  await dialog.getByRole('radio', { name: '무당', exact: true }).click();
  await dialog.getByRole('button', { name: '시작하기', exact: true }).click();
  // A new game opens the first chapter's prologue; skipping it goes to the map.
  await expect(screenTitle(page)).toHaveText(bundle.chapters[0]?.prologue?.title ?? '지도');
  if (bundle.chapters[0]?.prologue !== undefined) await page.getByRole('button', { name: '건너뛰기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('지도');
}

test('locks only coding when the compiler cannot load', async ({ page, context }) => {
  await routeClangDownloads(context, CLANG_ASSET, (route) => route.abort());
  await page.goto('/');
  await expectLoadFailure(page);

  await newGame(page);
  await openFromMap(page, bundle, 'c01-lesson-first-program');
  const runs = page.getByRole('button', { name: /^직접 실행해 보기/ });
  await expect(runs.first()).toBeVisible();
  for (const run of await runs.all()) {
    await expect(run).toBeDisabled();
    await expect(run).toHaveAccessibleDescription(CANNOT_RUN);
  }

  // The lesson and its quiz still work.
  await page.getByRole('button', { name: '퀴즈로 확인하기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('출력 연습');
  await answerCurrentQuestion(page, bundle);

  // Straight to the first mission: a save with its prerequisites done.
  await page.evaluate(() => {
    const { store } = (window as unknown as DebugWindow).__clg;
    const s = store.getState().save;
    if (s === null) throw new Error('no save to change');
    store.replaceSave({
      ...s,
      progress: { ...s.progress, completedNodes: ['c01-lesson-first-program', 'c01-quiz-print'] },
    });
  });
  await page.getByRole('button', { name: '지도로', exact: true }).click();
  await openFromMap(page, bundle, 'c01-mission-intro');
  for (const name of ['실행하기', '제출하기']) {
    const button = page.getByRole('button', { name, exact: true });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription(CANNOT_RUN);
  }
});

test('rejects tampered compiler files', async ({ page, context }) => {
  // Still valid WebAssembly after the change (an empty custom section added at the end), so nothing
  // but the integrity check can turn it away.
  let tamper = true;
  let servedValidWasm: boolean | null = null;
  await routeClangDownloads(context, CORE4, async (route) => {
    const response = await route.fetch();
    const original = await response.body();
    const body = tamper ? Buffer.concat([original, Buffer.from([0x00, 0x01, 0x00])]) : original;
    if (tamper) servedValidWasm = WebAssembly.validate(new Uint8Array(body));
    await route.fulfill({ status: 200, contentType: 'application/wasm', body });
  });
  // The browser reports the rejection in its log, not through console calls, so Playwright's console
  // events miss it; a DevTools session (Edge is Chromium) sees the workers' log entries too.
  const log: string[] = [];
  const devtools = await context.newCDPSession(page);
  devtools.on('Log.entryAdded', ({ entry }) => log.push(entry.text));
  await devtools.send('Log.enable');

  await page.goto('/');
  await expectLoadFailure(page);
  expect(servedValidWasm).toBe(true);
  expect(
    log.some((text) => text.includes("'integrity'") && text.includes('llvm.core4')),
    log.join('\n'),
  ).toBe(true);

  // The same route with the bytes as they were loads: what failed was the changed file.
  tamper = false;
  await compilerBand(page).getByRole('button', { name: '다시 시도', exact: true }).click();
  await expect(compilerBand(page)).toHaveAttribute('data-state', 'ready', { timeout: COMPILER_TIMEOUT_MS });
});

test('recovers after retry', async ({ page, context }) => {
  // Only the first load fails: its first download is cut off, everything after it passes.
  let cut = false;
  await routeClangDownloads(context, CLANG_ASSET, async (route) => {
    if (cut) {
      await route.continue();
      return;
    }
    cut = true;
    await route.abort();
  });
  await page.goto('/');
  await expectLoadFailure(page);

  await compilerBand(page).getByRole('button', { name: '다시 시도', exact: true }).click();
  await expect(compilerBand(page)).toHaveAttribute('data-state', 'ready', { timeout: COMPILER_TIMEOUT_MS });
  await expect(compilerBand(page)).toContainText('컴파일러 준비 완료');
});
