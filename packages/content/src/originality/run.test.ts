import { describe, expect, it } from 'vitest';
import { runOriginality } from './run.ts';

const sentence = 'this sentence is clearly longer than thirty characters';
const units = [{ where: 'a.md body', text: sentence }];
const none = { found: [] as string[], missing: ['c_main.pdf', 'cpp_main.pdf'] };

describe('runOriginality', () => {
  it('skips with a warning when no reference is usable', () => {
    const r = runOriginality({ units, pdfs: none, load: () => ({ unavailable: 'x' }), require: false });
    expect(r.status).toBe('skipped');
    expect(r.exitCode).toBe(0);
    expect(r.warnings.length).toBeGreaterThanOrEqual(1);
    expect(r.warnings).toContain('참고 PDF를 쓸 수 없어 독창성 검사를 건너뜁니다');
  });

  it('turns a skip into failure with require', () => {
    const r = runOriginality({ units, pdfs: none, load: () => ({ unavailable: 'x' }), require: true });
    expect(r.status).toBe('skipped');
    expect(r.exitCode).toBe(1);
  });

  it('fails when an overlap is found', () => {
    const r = runOriginality({
      units,
      pdfs: { found: ['/p/c_main.pdf'], missing: [] },
      load: () => ({ text: `zz ${sentence} zz` }),
      require: false,
    });
    expect(r.status).toBe('fail');
    expect(r.exitCode).toBe(1);
    expect(r.overlaps[0]?.reference).toBe('c_main.pdf');
  });

  it('checks with the usable reference when one of two is missing', () => {
    const r = runOriginality({
      units,
      pdfs: { found: ['/p/c_main.pdf'], missing: ['cpp_main.pdf'] },
      load: () => ({ text: 'unrelated reference text' }),
      require: false,
    });
    expect(r.status).toBe('pass');
    expect(r.exitCode).toBe(0);
    expect(r.warnings.join('\n')).toContain('cpp_main.pdf');
  });

  it('exits 1 on partial availability with require', () => {
    const r = runOriginality({
      units,
      pdfs: { found: ['/p/c_main.pdf'], missing: ['cpp_main.pdf'] },
      load: () => ({ text: 'unrelated reference text' }),
      require: true,
    });
    expect(r.status).toBe('pass');
    expect(r.exitCode).toBe(1);
  });
});
