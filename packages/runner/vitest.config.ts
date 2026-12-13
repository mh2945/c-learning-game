import { defineConfig } from 'vitest/config';

// Hooks load the compiler too, and several files do so at once.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 60_000 } });
