import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // Vitest blanks every stylesheet, `?raw` included; let raw reads through for the style tests.
      css: { include: [/\.css\?raw$/] },
    },
  }),
);
