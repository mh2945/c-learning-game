import { expect, test } from '@playwright/test';
import type { CodeRunner } from '@clg/core';

// `window` as the dev server and the e2e build expose it (src/debug-handle.ts).
type DebugWindow = { __clg: { runner: CodeRunner } };

// The five files the clang loader fetches; a Vite content hash may follow the name.
const CLANG_ASSET = /\/(llvm\.core[234]?|llvm-resources)(?:-[\w-]+)?\.(wasm|tar)(?:[?#]|$)/;
const SMALLEST_CLANG_ASSET = /\/llvm\.core4(?:-[\w-]+)?\.wasm(?:[?#]|$)/;

test('loads with its own fonts and no outside requests', async ({ page, context, baseURL }) => {
  const urls: string[] = [];
  context.on('request', (request) => urls.push(request.url()));

  await page.goto('/');
  await expect(page).toHaveTitle('C활자공방');

  // Nothing on this page is set in Galmuri11 yet, so load the face explicitly.
  const galmuri11 = await page.evaluate(async () => {
    await document.fonts.ready;
    const faces = await document.fonts.load('12px Galmuri11');
    return { faces: faces.length, ready: document.fonts.check('12px Galmuri11') };
  });
  expect(galmuri11.faces).toBeGreaterThan(0);
  expect(galmuri11.ready).toBe(true);

  expect(urls.some((url) => /Galmuri11[\w-]*\.woff2(?:[?#]|$)/.test(url))).toBe(true);
  expect(urls.filter((url) => !url.startsWith(`${baseURL}/`) && !/^(?:data|blob):/.test(url))).toEqual([]);
});

test('compiles and runs C in a browser worker', async ({ page, context, baseURL }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('worker', (worker) =>
    worker.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`[${worker.url()}] ${msg.text()}`);
    }),
  );
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  // Only the downloads count: the dev server also serves each asset's URL as a small `?import&url` module.
  const assetUrls: string[] = [];
  context.on('request', (request) => {
    if (request.resourceType() === 'fetch' && CLANG_ASSET.test(request.url())) assetUrls.push(request.url());
  });

  // Probe for Task 13: does context.route see a fetch() made inside the compile worker?
  const routedTypes: string[] = [];
  await context.route(SMALLEST_CLANG_ASSET, async (route) => {
    routedTypes.push(route.request().resourceType());
    await route.continue();
  });

  await page.goto('/');

  const health = await page.evaluate(() => (window as unknown as DebugWindow).__clg.runner.health());

  // Reported, not asserted: Task 13 picks its tamper mechanism from this.
  const probe = `${routedTypes.includes('fetch') ? 'yes' : 'no'} (routed: ${routedTypes.join(', ') || 'none'})`;
  test.info().annotations.push({ type: 'route-sees-worker-fetch', description: probe });
  console.log(`[probe] context.route saw the compile worker's fetch of llvm.core4.wasm: ${probe}`);

  expect(health.ok).toBe(true);
  expect(health.compiler).toMatch(/^clang /);

  const hello = await page.evaluate(() =>
    (window as unknown as DebugWindow).__clg.runner.run({
      code: '#include <stdio.h>\nint main(void){printf("안녕 %d\\n", 3);return 0;}',
    }),
  );
  expect(hello.compile.ok).toBe(true);
  expect(hello.results[0]).toMatchObject({ outcome: 'ok', stdout: '안녕 3\n' });

  const spin = await page.evaluate(() =>
    (window as unknown as DebugWindow).__clg.runner.run({ code: 'int main(void){for(;;){}}' }),
  );
  expect(spin.results[0]).toMatchObject({ outcome: 'timeout' });

  expect(consoleErrors).toEqual([]);
  expect(assetUrls).toHaveLength(5);
  expect(new Set(assetUrls.map((url) => CLANG_ASSET.exec(url)?.slice(1, 3).join('.'))).size).toBe(5);
  for (const url of assetUrls) expect(url.startsWith(`${baseURL}/`), url).toBe(true);
});
