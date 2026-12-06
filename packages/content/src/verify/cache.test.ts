import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RunRequest, RunResponse } from '@clg/core';
import { cacheKey, isCacheable, openRunCache } from './cache.ts';

const okResp = (): RunResponse => ({
  compile: { ok: true, diagnostics: [], durationMs: 5 },
  results: [{ passed: true, stdout: 'hi', stderr: '', exitCode: 0, outcome: 'ok', durationMs: 1 }],
});

describe('cacheKey', () => {
  const req: RunRequest = { code: 'int main(void){return 0;}', optLevel: 'O2', tests: [{ stdin: '', expected: 'x', mode: 'lenient' }] };

  it('ignores key order', () => {
    const reordered = { tests: [{ mode: 'lenient', expected: 'x', stdin: '' }], optLevel: 'O2', code: req.code } as RunRequest;
    expect(cacheKey(reordered)).toBe(cacheKey(req));
  });

  it('differs when code, optLevel or tests differ', () => {
    expect(cacheKey({ ...req, code: 'x' })).not.toBe(cacheKey(req));
    expect(cacheKey({ ...req, optLevel: 'O0' })).not.toBe(cacheKey(req));
    expect(cacheKey({ ...req, tests: [] })).not.toBe(cacheKey(req));
  });

  it('key changes with compiler version', () => {
    expect(cacheKey(req, 'a')).not.toBe(cacheKey(req, 'b'));
  });
});

describe('isCacheable', () => {
  it('accepts a normal response', () => {
    expect(isCacheable(okResp())).toBe(true);
  });
  it('rejects a timeout', () => {
    const r = okResp();
    r.results[0]!.outcome = 'timeout';
    expect(isCacheable(r)).toBe(false);
  });
  it('rejects a failed compile with only line 0 diagnostics', () => {
    const r: RunResponse = {
      compile: { ok: false, diagnostics: [{ line: 0, column: 0, severity: 'error', message: 'linker' }], durationMs: 1 },
      results: [],
    };
    expect(isCacheable(r)).toBe(false);
  });
  it('accepts a failed compile with a line > 0 diagnostic', () => {
    const r: RunResponse = {
      compile: { ok: false, diagnostics: [{ line: 3, column: 1, severity: 'error', message: 'bad' }], durationMs: 1 },
      results: [],
    };
    expect(isCacheable(r)).toBe(true);
  });
});

describe('openRunCache', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'clg-cache-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('round-trips through save and reopen', () => {
    const file = join(dir, 'sub', 'cache.json');
    const c = openRunCache(file);
    c.set('k', okResp());
    c.save();
    expect(readFileSync(file, 'utf8')).toContain('"version": 1');
    expect(openRunCache(file).get('k')).toEqual(okResp());
  });

  it('ignores a corrupt cache file', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, '{');
    expect(openRunCache(file).get('k')).toBeUndefined();
  });

  it('ignores a different version', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: 2, entries: { k: okResp() } }));
    expect(openRunCache(file).get('k')).toBeUndefined();
  });

  it('drops entries that fail the schema', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: 1, entries: { bad: { compile: 1 }, good: okResp() } }));
    const c = openRunCache(file);
    expect(c.get('bad')).toBeUndefined();
    expect(c.get('good')).toEqual(okResp());
  });

  it('save writes only entries used this session', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: 1, entries: { k1: okResp(), k2: okResp() } }));
    const c = openRunCache(file);
    c.get('k1');
    c.save();
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { entries: Record<string, unknown> };
    expect(Object.keys(saved.entries)).toEqual(['k1']);
  });
});
