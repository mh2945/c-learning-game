import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { contentBundleSchema } from '@clg/core';

const cliPath = fileURLToPath(new URL('./content.ts', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'clg-cli-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** A books folder with one book and no chapter. */
const empty = join(tmp, 'books');
mkdirSync(join(empty, 'c'), { recursive: true });
writeFileSync(join(empty, 'c', 'book.yaml'), 'id: c\norder: 1\ntitle: C언어 비급서\nmark: C\nsmall: null\ngreat: null\ndraft: true\n');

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
  it('verifies a book without chapters', () => {
    const r = run(['verify', '--drafts', '--books', empty]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('오류 0개');
  });

  it('exits 1 for a missing directory', () => {
    const r = run(['verify', '--books', join(tmp, 'missing')]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('책 폴더를 찾을 수 없습니다');
  });

  it('builds an empty bundle', () => {
    const out = join(tmp, 'out', 'b.json');
    const r = run(['build', '--drafts', '--books', empty, '--out', out]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('번들을 썼습니다');
    expect(existsSync(out)).toBe(true);
    const parsed = contentBundleSchema.parse(JSON.parse(readFileSync(out, 'utf8')));
    expect(parsed.chapters).toEqual([]);
    expect(parsed.books.map((b) => b.title)).toEqual(['C언어 비급서']);
  });

  it('keeps a draft book out of the bundle, and says so', () => {
    const r = run(['build', '--books', empty, '--out', join(tmp, 'draft', 'b.json')]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('쓰고 있는 책이라 번들에 넣지 않습니다: C언어 비급서');
    expect(r.stdout).toContain('번들에 넣을 책이 없습니다');
  });

  it('says so when a failed build writes no bundle', () => {
    const out = join(tmp, 'failed', 'b.json');
    const r = run(['build', '--books', join(tmp, 'missing'), '--out', out]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('번들을 쓰지 않았습니다');
    expect(existsSync(out)).toBe(false);
  });
});
