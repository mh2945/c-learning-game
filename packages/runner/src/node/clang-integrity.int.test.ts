import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLANG_ASSET_INTEGRITY } from '../browser/integrity.ts';

const genDir = dirname(fileURLToPath(import.meta.resolve('@yowasp/clang')));

describe('clang asset integrity table', () => {
  it('matches the installed files', () => {
    for (const [name, value] of Object.entries(CLANG_ASSET_INTEGRITY)) {
      const digest = createHash('sha256').update(readFileSync(join(genDir, name))).digest('base64');
      expect(value, name).toBe(`sha256-${digest}`);
    }
  });

  it('covers exactly the assets the bundle fetches', () => {
    const bundle = readFileSync(join(genDir, 'bundle.js'), 'utf8');
    const names = new Set([...bundle.matchAll(/new URL\("\.\/([^"]+\.(?:wasm|tar))", import\.meta\.url\)/g)].map((m) => m[1]));
    expect([...names].sort()).toEqual(Object.keys(CLANG_ASSET_INTEGRITY).sort());
  });
});
