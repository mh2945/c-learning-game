import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

describe('.gitignore guard', () => {
  it.each([
    'c_main.pdf',
    'cpp_main.pdf',
    'tools/.reference/x.txt',
    '.cache/content-runs.json',
    'packages/content/dist/bundle.json',
  ])('ignores %s', (path) => {
    const r = spawnSync('git', ['check-ignore', '--no-index', '-q', path], { cwd: repoRoot });
    expect(r.status).toBe(0);
  });
});
