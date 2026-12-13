import { defineConfig } from 'vitest/config';

// Hooks load the compiler too, and several files do so at once. Each file opens a compiler of its own, 74 MB with
// threads of its own: with twelve at once on 16 cores the first compile took 14 of the 15 seconds a compile may take,
// with four it takes 6, and all of them together take no longer.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 60_000, maxWorkers: 4 } });
