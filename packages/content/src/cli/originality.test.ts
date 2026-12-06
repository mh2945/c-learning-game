import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const cliPath = fileURLToPath(new URL('./originality.ts', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'clg-orig-cli-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function run(args: string[]): { status: number; stdout: string } {
  try {
    const stdout = execFileSync(process.execPath, [cliPath, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout };
  } catch (e) {
    const err = e as { status: number; stdout: string };
    return { status: err.status, stdout: err.stdout };
  }
}

describe('originality CLI', () => {
  // Invalid content stops the CLI before it looks for reference PDFs.
  it('reports schema errors in Korean', () => {
    const chapters = join(tmp, 'chapters');
    mkdirSync(join(chapters, '01-x'), { recursive: true });
    writeFileSync(join(chapters, '01-x', 'chapter.yaml'), 'id: c01\norder: first\ntitle: t\nconcepts: []\nnodes: []\n');
    const r = run(['--chapters', chapters]);
    expect(r.status).toBe(1);
    const message = r.stdout.split('\n').find((line) => line.includes(' order: '))?.split(' order: ')[1] ?? '';
    expect(message).toMatch(/[가-힣]/);
    expect(r.stdout).not.toMatch(/Invalid|expected|Too small/);
  });
});
