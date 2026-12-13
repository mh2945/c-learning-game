import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RunRequest, RunResponse } from '@clg/core';
import { clangArgs } from '@clg/runner';
import { CACHE_VERSION, cacheKey, isCacheable, openRunCache, regrade, runnerFingerprint } from './cache.ts';
import { stableStringify } from '../util/stable-json.ts';
import { HEADROOM_MS } from './jobs.ts';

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
    const fp = runnerFingerprint();
    expect(cacheKey(req, { ...fp, compiler: 'a' })).not.toBe(cacheKey(req, { ...fp, compiler: 'b' }));
  });

  it('keys on the clang arguments of every level, which carry the memory and stack limits', () => {
    const fp = runnerFingerprint();
    expect(fp.args).toEqual({ O0: clangArgs('O0'), O2: clangArgs('O2'), trap: clangArgs('trap') });
    expect(cacheKey(req)).toBe(cacheKey(req, fp));
    expect(cacheKey(req, { ...fp, args: { ...fp.args, O0: [...fp.args.O0, '-Wl,-z,stack-size=1'] } })).not.toBe(cacheKey(req));
    expect(cacheKey(req, { ...fp, args: { ...fp.args, O2: fp.args.O2.filter((a) => a !== '-Werror') } })).not.toBe(cacheKey(req));
    expect(cacheKey(req, { ...fp, args: { ...fp.args, trap: [...fp.args.trap, '-fsanitize=float-divide-by-zero'] } })).not.toBe(cacheKey(req));
    expect(cacheKey(req, { ...fp, memoryRuntime: `${fp.memoryRuntime} ` })).not.toBe(cacheKey(req));
    expect(cacheKey(req, { ...fp, names: `${fp.names} ` })).not.toBe(cacheKey(req));
  });
});

describe('cacheKey of a C++ program', () => {
  const c: RunRequest = { code: 'int main(){}' };
  const cpp: RunRequest = { ...c, language: 'cpp' };

  it('follows what is compiled into C++ programs, and C does not', () => {
    const fp = runnerFingerprint();
    const other = { ...fp, cpp: `${fp.cpp} ` };
    expect(cacheKey(cpp, other)).not.toBe(cacheKey(cpp));
    expect(cacheKey(c, other)).toBe(cacheKey(c));
    expect(cacheKey(cpp)).not.toBe(cacheKey(c));
  });

  it('leaves the keys of the programs in C as they were', () => {
    // Stored before there was C++: a change here runs every question again.
    const { cpp: _cpp, ...before } = runnerFingerprint();
    const text = stableStringify({ v: CACHE_VERSION, ...before, req: c });
    expect(cacheKey(c)).toBe(createHash('sha256').update(text).digest('hex'));
  });
});

describe('regrade', () => {
  const run = (stdout: string, passed: boolean | null, outcome: 'ok' | 'crash' = 'ok') => ({
    passed, stdout, stderr: '', exitCode: outcome === 'ok' ? 0 : null, outcome, durationMs: 1,
  });

  it('grades cached test results again with the request tests', () => {
    const r: RunRequest = { code: 'c', tests: [{ stdin: '', expected: 'hi', mode: 'lenient' }, { stdin: '', expected: 'hi', mode: 'exact' }, { stdin: '', expected: 'hi', mode: 'lenient' }] };
    const stale: RunResponse = { compile: okResp().compile, results: [run('hi \n', false), run('hi \n', true), run('hi', true, 'crash')] };
    expect(regrade(r, stale).results.map((x) => x.passed)).toEqual([true, false, false]);
  });

  it('gives runs without tests passed: null and leaves the rest of the response alone', () => {
    const stale: RunResponse = { compile: okResp().compile, results: [run('hi', true)] };
    const out = regrade({ code: 'c' }, stale);
    expect(out.results[0]).toEqual({ ...stale.results[0], passed: null });
    expect(out.compile).toBe(stale.compile);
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
  it('rejects an executor failure but accepts a crash of the program', () => {
    const r = okResp();
    r.results[0] = { ...r.results[0]!, outcome: 'crash', exitCode: null, crashReason: '실행기 오류: 내부 오류가 발생했습니다.' };
    expect(isCacheable(r)).toBe(false);
    r.results[0] = { ...r.results[0], crashReason: '0으로 나누었습니다' };
    expect(isCacheable(r)).toBe(true);
  });
  it('rejects a run slow enough to warn about, so the warning is measured again next time', () => {
    const r = okResp();
    r.results[0]!.durationMs = HEADROOM_MS + 1;
    expect(isCacheable(r)).toBe(false);
    r.results[0]!.durationMs = HEADROOM_MS;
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
    expect(readFileSync(file, 'utf8')).toContain(`"version": ${CACHE_VERSION}`);
    expect(openRunCache(file).get('k')).toEqual(okResp());
  });

  it('ignores a corrupt cache file', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, '{');
    expect(openRunCache(file).get('k')).toBeUndefined();
  });

  it('ignores a different version', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: CACHE_VERSION + 1, entries: { k: okResp() } }));
    expect(openRunCache(file).get('k')).toBeUndefined();
  });

  it('drops entries that fail the schema', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: CACHE_VERSION, entries: { bad: { compile: 1 }, good: okResp() } }));
    const c = openRunCache(file);
    expect(c.get('bad')).toBeUndefined();
    expect(c.get('good')).toEqual(okResp());
  });

  it('save writes only entries used this session', () => {
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify({ version: CACHE_VERSION, entries: { k1: okResp(), k2: okResp() } }));
    const c = openRunCache(file);
    c.get('k1');
    c.save();
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { entries: Record<string, unknown> };
    expect(Object.keys(saved.entries)).toEqual(['k1']);
  });
});
