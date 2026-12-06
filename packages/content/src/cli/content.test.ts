import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { contentBundleSchema } from '@clg/core';

const cliPath = fileURLToPath(new URL('./content.ts', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'clg-cli-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function run(args: string[]): { status: number; stdout: string } {
  try {
    const stdout = execFileSync(process.execPath, [cliPath, ...args, '--no-cache'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, stdout };
  } catch (e) {
    const err = e as { status: number; stdout: string };
    return { status: err.status, stdout: err.stdout };
  }
}

describe('content CLI', () => {
  it('verifies an empty chapters directory', () => {
    const r = run(['verify', '--chapters', tmp]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('오류 0개');
  });

  it('exits 1 for a missing directory', () => {
    const r = run(['verify', '--chapters', join(tmp, 'missing')]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('챕터 디렉터리를 찾을 수 없습니다');
  });

  it('builds an empty bundle', () => {
    const out = join(tmp, 'out', 'b.json');
    const r = run(['build', '--chapters', tmp, '--out', out]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('번들을 썼습니다');
    expect(existsSync(out)).toBe(true);
    const parsed = contentBundleSchema.parse(JSON.parse(readFileSync(out, 'utf8')));
    expect(parsed.chapters).toEqual([]);
  });

  it('says so when a failed build writes no bundle', () => {
    const out = join(tmp, 'failed', 'b.json');
    const r = run(['build', '--chapters', join(tmp, 'missing'), '--out', out]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('번들을 쓰지 않았습니다');
    expect(existsSync(out)).toBe(false);
  });
});
