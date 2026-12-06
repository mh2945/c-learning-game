import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { MIN_REFERENCE_CHARS } from './match.ts';
import { loadReferenceText, mainCheckoutRoot, resolveReferencePdfs } from './reference.ts';

describe('resolveReferencePdfs', () => {
  const both = (root: string) => [join(root, 'c_main.pdf'), join(root, 'cpp_main.pdf')];
  const under = (p: string, root: string) => p.replaceAll('\\', '/').startsWith(`${root}/`);

  it('prefers the repo root', () => {
    const exists = (p: string) => under(p, '/repo') || under(p, '/main');
    const r = resolveReferencePdfs({ explicit: [], repoRoot: '/repo', mainRoot: '/main', exists });
    expect(r).toEqual({ found: both('/repo'), missing: [] });
  });

  it('finds PDFs in the main checkout', () => {
    const exists = (p: string) => under(p, '/main');
    const r = resolveReferencePdfs({ explicit: [], repoRoot: '/repo', mainRoot: '/main', exists });
    expect(r).toEqual({ found: both('/main'), missing: [] });
  });

  it('looks only at explicit files when given and reports missing names', () => {
    const exists = (p: string) => p === '/x/a.pdf';
    const r = resolveReferencePdfs({ explicit: ['/x/a.pdf', '/x/b.pdf'], repoRoot: '/repo', mainRoot: null, exists });
    expect(r.found).toEqual(['/x/a.pdf']);
    expect(r.missing).toEqual(['/x/b.pdf']);
  });

  it('lists names in missing when nothing exists', () => {
    const r = resolveReferencePdfs({ explicit: [], repoRoot: '/repo', mainRoot: null, exists: () => false });
    expect(r).toEqual({ found: [], missing: ['c_main.pdf', 'cpp_main.pdf'] });
  });
});

describe('loadReferenceText', () => {
  const setup = () => {
    const dir = mkdtempSync(join(tmpdir(), 'clg-ref-'));
    const pdf = join(dir, 'x.pdf');
    writeFileSync(pdf, 'fake pdf bytes');
    const cacheDir = join(dir, 'cache');
    return { pdf, cacheDir };
  };
  const longText = 'abcdefghij '.repeat(MIN_REFERENCE_CHARS / 10 + 10);
  const writer = (text: string) => vi.fn((_pdf: string, out: string) => writeFileSync(out, text));

  it('extracts once and then uses the cache', () => {
    const { pdf, cacheDir } = setup();
    const extract = writer(longText);
    expect(loadReferenceText(pdf, { cacheDir, extract })).toEqual({ text: longText });
    expect(loadReferenceText(pdf, { cacheDir, extract })).toEqual({ text: longText });
    expect(extract).toHaveBeenCalledTimes(1);
  });

  it('does not call extract when the cache file exists', () => {
    const { pdf, cacheDir } = setup();
    const first = writer(longText);
    loadReferenceText(pdf, { cacheDir, extract: first });
    const second = vi.fn();
    expect(loadReferenceText(pdf, { cacheDir, extract: second })).toEqual({ text: longText });
    expect(second).not.toHaveBeenCalled();
  });

  it('rejects too-short text and removes the cache file', () => {
    const { pdf, cacheDir } = setup();
    const result = loadReferenceText(pdf, { cacheDir, extract: writer('short') });
    expect(result).toEqual({ unavailable: '추출된 텍스트가 너무 적습니다' });
    expect(readdirSync(cacheDir)).toEqual([]);
  });

  it('never has a partial extraction at the cache path, so a killed run leaves nothing to trust', () => {
    const { pdf, cacheDir } = setup();
    const cachedDuringExtraction: string[][] = [];
    const killed = (_pdf: string, out: string): void => {
      writeFileSync(out, longText.slice(0, longText.length / 2));
      cachedDuringExtraction.push(readdirSync(cacheDir).filter((f) => f.endsWith('.txt')));
      throw Object.assign(new Error('Command failed: pdftotext'), { signal: 'SIGTERM' });
    };
    const result = loadReferenceText(pdf, { cacheDir, extract: killed });
    expect('unavailable' in result && result.unavailable).toContain('텍스트 추출에 실패했습니다');
    expect(cachedDuringExtraction).toEqual([[]]);
    expect(readdirSync(cacheDir)).toEqual([]);

    const extract = writer(longText);
    expect(loadReferenceText(pdf, { cacheDir, extract })).toEqual({ text: longText });
    expect(extract).toHaveBeenCalledTimes(1);
  });

  it('reports an extractor that wrote nothing as a failed extraction', () => {
    const { pdf, cacheDir } = setup();
    const result = loadReferenceText(pdf, { cacheDir, extract: () => undefined });
    expect(result).toEqual({ unavailable: '텍스트 추출에 실패했습니다: 결과 파일이 없습니다' });
    expect(readdirSync(cacheDir)).toEqual([]);
  });

  it('reports ENOENT from the extractor as pdftotext missing', () => {
    const { pdf, cacheDir } = setup();
    const extract = (): void => {
      throw Object.assign(new Error('spawn pdftotext ENOENT'), { code: 'ENOENT' });
    };
    const result = loadReferenceText(pdf, { cacheDir, extract });
    expect('unavailable' in result && result.unavailable).toContain('pdftotext');
    expect(existsSync(cacheDir) ? readdirSync(cacheDir) : []).toEqual([]);
  });
});

describe('mainCheckoutRoot', () => {
  it('finds the main checkout of this repository', () => {
    const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
    expect(mainCheckoutRoot(repoRoot)).not.toBeNull();
  });
});
