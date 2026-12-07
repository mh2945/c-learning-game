import { defineConfig } from '@playwright/test';

// `preview` serves the hashed production build (built with --mode e2e for the debug handle).
const preview = process.env.CLG_E2E_TARGET === 'preview';
const baseURL = preview ? 'http://127.0.0.1:4173' : 'http://127.0.0.1:5173';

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
  webServer: {
    command: preview ? 'npm run build -- --mode e2e && npm run preview' : 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
