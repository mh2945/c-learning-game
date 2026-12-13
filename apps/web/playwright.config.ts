import { defineConfig } from '@playwright/test';

// `preview` serves the hashed production build. It is built with --mode e2e for the debug handle, so it
// goes to its own folder and port: the plain `dist` never carries `window.__clg`, and a plain
// `npm run preview` on 4173 can never be reused in its place. The inner `dist` keeps the bundle under
// the root ESLint config's `**/dist/**` ignore; `dist-e2e/` is gitignored.
const preview = process.env.CLG_E2E_TARGET === 'preview';
const E2E_PREVIEW_PORT = 4174;
const E2E_OUT_DIR = 'dist-e2e/dist';
// A game that is already served somewhere, such as the published one; its address ends with a slash. That
// build has no debug handle, so only golden-path.spec.ts can play it.
const site = process.env.CLG_E2E_SITE;
const baseURL = site ?? (preview ? `http://127.0.0.1:${E2E_PREVIEW_PORT}` : 'http://127.0.0.1:5173');

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 300_000,
  expect: { timeout: 20_000 },
  use: {
    // The system Edge: no browser is downloaded.
    channel: 'msedge',
    baseURL,
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  ...(site === undefined && {
    webServer: {
      command: preview
        ? `npm run build -- --mode e2e --outDir ${E2E_OUT_DIR} && npm run preview -- --outDir ${E2E_OUT_DIR} --port ${E2E_PREVIEW_PORT}`
        : 'npm run dev',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  }),
});
