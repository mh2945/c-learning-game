import { availableParallelism } from 'node:os';
import type { CodeRunner, RunResponse } from '@clg/core';
import { cacheKey, isCacheable, regrade, type RunCache } from './cache.ts';
import type { RunJob } from './jobs.ts';

export interface DisposableRunner extends CodeRunner {
  dispose(): void;
}

export interface RunJobsOptions {
  createRunner: () => DisposableRunner;
  concurrency: number;
  /** Awaited once before anything runs, when a program in C++ is among what is left to run. */
  beforeCpp?: () => Promise<unknown>;
  cache?: RunCache;
  onProgress?: (done: number, total: number) => void;
}

export function defaultConcurrency(): number {
  return Math.max(1, Math.min(4, availableParallelism() - 1));
}

export async function runJobs(
  jobs: readonly RunJob[],
  opts: RunJobsOptions,
): Promise<{ results: Map<string, RunResponse>; executed: number; cached: number }> {
  // Group job ids by request so identical requests run once.
  const byKey = new Map<string, { req: RunJob['req']; ids: string[] }>();
  for (const job of jobs) {
    const key = cacheKey(job.req);
    const group = byKey.get(key);
    if (group) group.ids.push(job.id);
    else byKey.set(key, { req: job.req, ids: [job.id] });
  }

  const total = byKey.size;
  const results = new Map<string, RunResponse>();
  let done = 0;
  let executed = 0;
  let cached = 0;
  const finish = (ids: string[], resp: RunResponse): void => {
    for (const id of ids) results.set(id, resp);
    opts.onProgress?.(++done, total);
  };

  const queue: { key: string; req: RunJob['req']; ids: string[] }[] = [];
  for (const [key, { req, ids }] of byKey) {
    const hit = opts.cache?.get(key);
    if (hit) {
      cached++;
      finish(ids, regrade(req, hit));
    } else {
      queue.push({ key, req, ids });
    }
  }

  if (queue.some(({ req }) => req.language === 'cpp')) await opts.beforeCpp?.();

  const runners: DisposableRunner[] = [];
  let failed = false;
  let firstError: unknown;
  try {
    const workerCount = Math.min(Math.max(1, opts.concurrency), queue.length);
    const worker = async (runner: DisposableRunner): Promise<void> => {
      while (!failed) {
        const item = queue.shift();
        if (!item) return;
        try {
          const resp = await runner.run(item.req);
          executed++;
          if (isCacheable(resp)) opts.cache?.set(item.key, resp);
          finish(item.ids, resp);
        } catch (e) {
          if (!failed) {
            failed = true;
            firstError = e;
          }
          return;
        }
      }
    };
    const workers: Promise<void>[] = [];
    for (let i = 0; i < workerCount; i++) {
      const runner = opts.createRunner();
      runners.push(runner);
      workers.push(worker(runner));
    }
    await Promise.all(workers);
  } finally {
    for (const runner of runners) runner.dispose();
  }
  if (failed) throw firstError;
  return { results, executed, cached };
}
