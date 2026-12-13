import { describe, expect, it } from 'vitest';
import type { RunRequest, RunResponse } from '@clg/core';
import { cacheKey, type RunCache } from './cache.ts';
import { defaultConcurrency, runJobs, type DisposableRunner } from './pool.ts';

const resp = (outcome: 'ok' | 'timeout' = 'ok'): RunResponse => ({
  compile: { ok: true, diagnostics: [], durationMs: 1 },
  results: [{ passed: true, stdout: '', stderr: '', exitCode: 0, outcome, durationMs: 1 }],
});
const req = (code: string): RunRequest => ({ code });

class FakeRunner implements DisposableRunner {
  calls: RunRequest[] = [];
  disposed = 0;
  constructor(private readonly onRun: (r: RunRequest) => Promise<RunResponse>) {}
  run(r: RunRequest): Promise<RunResponse> {
    this.calls.push(r);
    return this.onRun(r);
  }
  health(): Promise<never> {
    throw new Error('unused');
  }
  dispose(): void {
    this.disposed++;
  }
}

function memCache(initial: Record<string, RunResponse> = {}): RunCache & { sets: string[] } {
  const m = new Map(Object.entries(initial));
  const sets: string[] = [];
  return {
    sets,
    get: (k) => m.get(k),
    set: (k, v) => {
      sets.push(k);
      m.set(k, v);
    },
    save: () => {},
  };
}

describe('runJobs', () => {
  it('runs a duplicate request once and gives every id the result', async () => {
    const runners: FakeRunner[] = [];
    const { results, executed } = await runJobs(
      [
        { id: 'a', req: req('x') },
        { id: 'b', req: req('x') },
      ],
      {
        concurrency: 2,
        createRunner: () => {
          const r = new FakeRunner(async () => resp());
          runners.push(r);
          return r;
        },
      },
    );
    expect(runners.flatMap((r) => r.calls)).toHaveLength(1);
    expect(executed).toBe(1);
    expect(results.get('a')).toBeDefined();
    expect(results.get('a')).toBe(results.get('b'));
  });

  it('never exceeds the concurrency limit and creates only that many runners', async () => {
    let active = 0;
    let peak = 0;
    let created = 0;
    const runners: FakeRunner[] = [];
    const jobs = Array.from({ length: 5 }, (_, i) => ({ id: `j${i}`, req: req(`c${i}`) }));
    await runJobs(jobs, {
      concurrency: 2,
      createRunner: () => {
        created++;
        const r = new FakeRunner(async () => {
          active++;
          peak = Math.max(peak, active);
          await new Promise((res) => setTimeout(res, 5));
          active--;
          return resp();
        });
        runners.push(r);
        return r;
      },
    });
    expect(peak).toBe(2);
    expect(created).toBe(2);
    expect(runners.every((r) => r.disposed === 1)).toBe(true);
  });

  it('gets ready for C++ once, before it runs any program, and only when a program in C++ is left to run', async () => {
    const cpp: RunRequest = { code: 'x', language: 'cpp' };
    const order = async (requests: RunRequest[], cache?: RunCache): Promise<string[]> => {
      const seen: string[] = [];
      await runJobs(
        requests.map((r, i) => ({ id: `j${i}`, req: r })),
        {
          concurrency: 2,
          createRunner: () =>
            new FakeRunner(async () => {
              seen.push('run');
              return resp();
            }),
          beforeCpp: async () => {
            await new Promise((res) => setTimeout(res, 5));
            seen.push('ready');
          },
          ...(cache === undefined ? {} : { cache }),
        },
      );
      return seen;
    };
    expect(await order([req('x'), cpp, { ...cpp, code: 'y' }])).toEqual(['ready', 'run', 'run', 'run']);
    expect(await order([req('x')])).toEqual(['run']);
    expect(await order([req('x'), cpp], memCache({ [cacheKey(cpp)]: resp() }))).toEqual(['run']);
  });

  it('creates no runner when everything is cached', async () => {
    const jobs = Array.from({ length: 5 }, (_, i) => ({ id: `j${i}`, req: req(`c${i}`) }));
    const cache = memCache(Object.fromEntries(jobs.map((j) => [cacheKey(j.req), resp()])));
    let created = 0;
    const out = await runJobs(jobs, {
      concurrency: 3,
      cache,
      createRunner: () => {
        created++;
        return new FakeRunner(async () => resp());
      },
    });
    expect(created).toBe(0);
    expect(out.executed).toBe(0);
    expect(out.cached).toBe(5);
    expect(out.results.size).toBe(5);
  });

  it('grades a cached mission result again instead of trusting its stored passed flags', async () => {
    const mission: RunRequest = { code: 'm', tests: [{ stdin: '', expected: 'hi', mode: 'lenient' }] };
    const stored: RunResponse = { ...resp(), results: [{ ...resp().results[0]!, stdout: 'bye\n', passed: true }] };
    const out = await runJobs([{ id: 'm', req: mission }], {
      concurrency: 1,
      cache: memCache({ [cacheKey(mission)]: stored }),
      createRunner: () => new FakeRunner(async () => resp()),
    });
    expect(out.cached).toBe(1);
    expect(out.results.get('m')?.results[0]?.passed).toBe(false);
  });

  it('does not cache executor failures', async () => {
    const cache = memCache();
    const broken: RunResponse = {
      ...resp(),
      results: [{ ...resp().results[0]!, outcome: 'crash', exitCode: null, crashReason: '실행기 오류: 내부 오류가 발생했습니다.' }],
    };
    await runJobs([{ id: 'x', req: req('x') }], { concurrency: 1, cache, createRunner: () => new FakeRunner(async () => broken) });
    expect(cache.sets).toEqual([]);
  });

  it('does not cache timeouts', async () => {
    const cache = memCache();
    await runJobs(
      [
        { id: 't', req: req('t') },
        { id: 'o', req: req('o') },
      ],
      {
        concurrency: 1,
        cache,
        createRunner: () => new FakeRunner(async (r) => (r.code === 't' ? resp('timeout') : resp())),
      },
    );
    expect(cache.sets).toEqual([cacheKey(req('o'))]);
  });

  it('disposes every runner once when a job rejects, and rejects with the first error', async () => {
    const runners: FakeRunner[] = [];
    const jobs = Array.from({ length: 6 }, (_, i) => ({ id: `j${i}`, req: req(`c${i}`) }));
    const boom = new Error('boom');
    await expect(
      runJobs(jobs, {
        concurrency: 3,
        createRunner: () => {
          const r = new FakeRunner(async (q) => {
            await new Promise((res) => setTimeout(res, 2));
            if (q.code === 'c1') throw boom;
            return resp();
          });
          runners.push(r);
          return r;
        },
      }),
    ).rejects.toBe(boom);
    expect(runners.length).toBeGreaterThan(0);
    expect(runners.every((r) => r.disposed === 1)).toBe(true);
    expect(runners.flatMap((r) => r.calls).length).toBeLessThan(6);
  });

  it('reports progress ending at (total, total) and disposes on success', async () => {
    const runners: FakeRunner[] = [];
    const calls: [number, number][] = [];
    const cache = memCache({ [cacheKey(req('c0'))]: resp() });
    await runJobs(
      [
        { id: 'a', req: req('c0') },
        { id: 'b', req: req('c1') },
        { id: 'c', req: req('c2') },
        { id: 'd', req: req('c2') },
      ],
      {
        concurrency: 2,
        cache,
        onProgress: (d, t) => calls.push([d, t]),
        createRunner: () => {
          const r = new FakeRunner(async () => resp());
          runners.push(r);
          return r;
        },
      },
    );
    expect(calls).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
    expect(runners.every((r) => r.disposed === 1)).toBe(true);
  });

  it('does not call onProgress with no jobs', async () => {
    let n = 0;
    const out = await runJobs([], { concurrency: 2, onProgress: () => n++, createRunner: () => new FakeRunner(async () => resp()) });
    expect(n).toBe(0);
    expect(out.results.size).toBe(0);
  });
});

describe('defaultConcurrency', () => {
  it('is between 1 and 4', () => {
    const n = defaultConcurrency();
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(4);
  });
});
