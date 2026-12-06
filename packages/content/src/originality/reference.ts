import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { MIN_REFERENCE_CHARS, REFERENCE_PDF_NAMES, normalizeForOriginality } from './match.ts';

export function resolveReferencePdfs(opts: {
  explicit: readonly string[];
  repoRoot: string;
  mainRoot: string | null;
  exists: (p: string) => boolean;
}): { found: string[]; missing: string[] } {
  const found: string[] = [];
  const missing: string[] = [];
  if (opts.explicit.length > 0) {
    for (const p of opts.explicit) (opts.exists(p) ? found : missing).push(p);
    return { found, missing };
  }
  const roots = opts.mainRoot === null ? [opts.repoRoot] : [opts.repoRoot, opts.mainRoot];
  for (const name of REFERENCE_PDF_NAMES) {
    const hit = roots.map((r) => join(r, name)).find((p) => opts.exists(p));
    if (hit === undefined) missing.push(name);
    else found.push(hit);
  }
  return { found, missing };
}

/** 워크트리에서도 메인 체크아웃의 PDF를 찾기 위해 공통 git 디렉터리의 부모를 돌려준다. */
export function mainCheckoutRoot(repoRoot: string): string | null {
  try {
    const out = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out === '' ? null : dirname(out);
  } catch {
    return null;
  }
}

export function extractWithPdftotext(pdf: string, out: string): void {
  execFileSync(process.env.CLG_PDFTOTEXT ?? 'pdftotext', ['-enc', 'UTF-8', '-q', pdf, out]);
}

export function loadReferenceText(
  pdf: string,
  opts: { cacheDir: string; extract?: (pdf: string, out: string) => void },
): { text: string } | { unavailable: string } {
  const hash = createHash('sha256').update(readFileSync(pdf)).digest('hex').slice(0, 16);
  const cache = join(opts.cacheDir, `${hash}.txt`);
  if (!existsSync(cache)) {
    mkdirSync(opts.cacheDir, { recursive: true });
    // Extract into a temporary file and move it into place only when the extractor succeeds: a run
    // killed mid-extraction must not leave a partial text that every later run would trust.
    const tmp = `${cache}.tmp-${process.pid}`;
    try {
      (opts.extract ?? extractWithPdftotext)(pdf, tmp);
    } catch (e) {
      rmSync(tmp, { force: true });
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { unavailable: 'pdftotext를 찾을 수 없습니다' };
      return { unavailable: `텍스트 추출에 실패했습니다: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}` };
    }
    if (!existsSync(tmp)) return { unavailable: '텍스트 추출에 실패했습니다: 결과 파일이 없습니다' };
    renameSync(tmp, cache);
  }
  const text = readFileSync(cache, 'utf8');
  if (normalizeForOriginality(text).length < MIN_REFERENCE_CHARS) {
    rmSync(cache, { force: true });
    return { unavailable: '추출된 텍스트가 너무 적습니다' };
  }
  return { text };
}
