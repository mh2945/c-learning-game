import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { normalizeForOriginality } from '../originality/match.ts';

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

const BOOK = 'id: c\norder: 1\ntitle: C언어 비급서\nmark: C\nsmall: null\ngreat: null\n';

describe('originality CLI', () => {
  // Invalid content stops the CLI before it looks for reference PDFs.
  it('reports schema errors in Korean', () => {
    const books = join(tmp, 'books');
    const chapters = join(books, 'c', 'chapters');
    mkdirSync(join(chapters, '01-x'), { recursive: true });
    writeFileSync(join(books, 'c', 'book.yaml'), BOOK);
    writeFileSync(join(chapters, '01-x', 'chapter.yaml'), 'id: c01\norder: first\ntitle: t\nconcepts: []\nnodes: []\n');
    const r = run(['--books', books]);
    expect(r.status).toBe(1);
    const message = r.stdout.split('\n').find((line) => line.includes(' order: '))?.split(' order: ')[1] ?? '';
    expect(message).toMatch(/[가-힣]/);
    expect(r.stdout).not.toMatch(/Invalid|expected|Too small/);
  });

  it('exits 2 on an unexpected error', () => {
    expect(run(['--no-such-flag']).status).toBe(2);
  });
});

// Everything lives under the temporary directory: a draft chapter whose only long text is the lesson
// sentence S, a fake PDF, and an extraction cache planted under the PDF's hash so pdftotext never runs.
describe('originality CLI against a planted reference', () => {
  const S = '이 문장은 독창성 검사가 겹친 구간을 제대로 찾아내는지 보려고 테스트가 직접 지어낸 예문입니다.';
  const filler = '가나다라마바사아자차카타파하'.repeat(800);
  const fillerSlice = filler.slice(3, 23);
  const MARKER = '참고문헌에만있는표식';
  const root = join(tmp, 'planted');
  const books = join(root, 'books');
  const chapters = join(books, 'c', 'chapters');
  const pdf = join(root, 'ref.pdf');

  beforeAll(() => {
    mkdirSync(join(chapters, '01-x', 'lessons'), { recursive: true });
    writeFileSync(join(books, 'c', 'book.yaml'), BOOK);
    writeFileSync(
      join(chapters, '01-x', 'chapter.yaml'),
      [
        'id: c01',
        'order: 1',
        'title: 시험 장',
        'draft: true',
        'concepts:',
        '  - id: c01.x',
        '    name: 개념',
        'nodes:',
        '  - id: c01-lesson-a',
        '    title: 레슨',
        '    requires: []',
        '    kind: lesson',
        '    file: lessons/a.md',
        '',
      ].join('\n'),
    );
    writeFileSync(join(chapters, '01-x', 'lessons', 'a.md'), `${S}\n`);
    writeFileSync(pdf, 'not really a pdf');
  });

  /** Writes `text` where the CLI looks for the extracted text of `pdf`, and returns the cache directory. */
  function plantCache(name: string, text: string): string {
    const dir = join(root, name);
    mkdirSync(dir, { recursive: true });
    const hash = createHash('sha256').update(readFileSync(pdf)).digest('hex').slice(0, 16);
    writeFileSync(join(dir, `${hash}.txt`), text);
    return dir;
  }

  it('exits 0 and says it skipped when no reference is usable', () => {
    const r = run(['--books', books, '--pdf', join(root, 'none.pdf'), '--cache-dir', join(root, 'c0')]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('독창성 검사를 건너뛰었습니다');
  });

  it('exits 1 for the same skip with --require', () => {
    const r = run(['--books', books, '--pdf', join(root, 'none.pdf'), '--cache-dir', join(root, 'c0'), '--require']);
    expect(r.status).toBe(1);
  });

  it('exits 0 when nothing overlaps', () => {
    const r = run(['--books', books, '--pdf', pdf, '--cache-dir', plantCache('c1', filler)]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('일치 0건 (참고 1개)');
  });

  it('prints only our excerpt on overlap', () => {
    expect(normalizeForOriginality(S)).not.toContain(fillerSlice);
    const r = run(['--books', books, '--pdf', pdf, '--cache-dir', plantCache('c2', `${filler}\n${S}\n${MARKER}`)]);
    expect(r.status).toBe(1);
    const line = r.stdout.split('\n').find((l) => l.startsWith('일치  ') && l.includes('lessons/a.md'));
    expect(line).toBeDefined();
    expect(line).toContain(normalizeForOriginality(S).slice(0, 20));
    expect(r.stdout).not.toContain(MARKER);
    expect(r.stdout).not.toContain(fillerSlice);
  });
});
