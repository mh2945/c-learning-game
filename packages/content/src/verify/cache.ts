import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { OPT_LEVELS, compareOutput, runResponseSchema, type OptLevel, type RunRequest, type RunResponse } from '@clg/core';
import { CLANG_PACKAGE_VERSION, LIMITS, MEMORY_RUNTIME, NAMES_FILE, clangArgs, cppPartsRecipe, isExecutorFailure } from '@clg/runner';
import { stableStringify } from '../util/stable-json.ts';
import { HEADROOM_MS } from './jobs.ts';

/**
 * Cache file format version; files with another version are ignored. Bump it whenever the runner's
 * execution semantics change in a way the key below does not capture (how a program is compiled,
 * run or reported), and whenever the key's shape changes.
 * 2: the key holds the clang arguments of both levels.
 * 3: the key holds the clang arguments of every level.
 * 4: the key holds the memory checker linked into every checked program.
 */
export const CACHE_VERSION = 4;

/**
 * The same for what only a program in C++ notices, so that the runs in C stay.
 * 2: a stopped program ends at once; its destructors no longer run.
 */
const CPP_VERSION = 2;

/** Everything about the runner, besides the request, that decides a run's outcome. */
export interface RunnerFingerprint {
  compiler: string;
  execTimeoutMs: number;
  outputLimitBytes: number;
  /** clangArgs per level: they carry -Werror, the memory limit and the stack size. */
  args: Record<OptLevel, string[]>;
  /** The source of the memory checker linked into every checked program. */
  memoryRuntime: string;
  /** The file included before every program. */
  names: string;
  /** What C++ programs are compiled with besides; no part of the key of a program in C. */
  cpp: string;
}

export function runnerFingerprint(): RunnerFingerprint {
  return {
    compiler: CLANG_PACKAGE_VERSION,
    execTimeoutMs: LIMITS.execTimeoutMs,
    outputLimitBytes: LIMITS.outputLimitBytes,
    args: { O0: clangArgs('O0'), O2: clangArgs('O2'), trap: clangArgs('trap') },
    memoryRuntime: MEMORY_RUNTIME,
    names: NAMES_FILE.text,
    cpp: JSON.stringify([CPP_VERSION, cppPartsRecipe(), OPT_LEVELS.map((opt) => clangArgs(opt, undefined, 'cpp'))]),
  };
}

const CURRENT_RUNNER = runnerFingerprint();

export function cacheKey(req: RunRequest, runner: RunnerFingerprint = CURRENT_RUNNER): string {
  const { cpp, ...c } = runner;
  const text = stableStringify({ v: CACHE_VERSION, ...c, ...(req.language === 'cpp' ? { cpp } : {}), req });
  return createHash('sha256').update(text).digest('hex');
}

/**
 * Only outcomes of the program itself are stored. Compiler-internal failures, timeouts and link errors
 * depend on the machine; executor failures say nothing about the program; and a run slow enough to
 * warn about must be timed again, or its warning would stay after the program got faster.
 */
export function isCacheable(resp: RunResponse): boolean {
  if (resp.results.some((r) => r.outcome === 'timeout' || isExecutorFailure(r) || r.durationMs > HEADROOM_MS)) {
    return false;
  }
  return resp.compile.ok || resp.compile.diagnostics.some((d) => d.line > 0);
}

/**
 * A cached response's `passed` flags were graded when it was stored. Grade them again against the
 * request's tests with today's compareOutput (as the runner does), so a grading change cannot hide
 * behind the cache. Runs without tests get `passed: null`.
 */
export function regrade(req: RunRequest, resp: RunResponse): RunResponse {
  return {
    ...resp,
    results: resp.results.map((r, k) => {
      const test = req.tests?.[k];
      const passed = test === undefined ? null : r.outcome === 'ok' && compareOutput(r.stdout, test.expected, test.mode);
      return { ...r, passed };
    }),
  };
}

export interface RunCache {
  get(key: string): RunResponse | undefined;
  set(key: string, resp: RunResponse): void;
  save(): void;
}

function readEntries(file: string): Map<string, RunResponse> {
  const entries = new Map<string, RunResponse>();
  if (!existsSync(file)) return entries;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return entries;
  }
  if (parsed === null || typeof parsed !== 'object') return entries;
  const { version, entries: raw } = parsed as { version?: unknown; entries?: unknown };
  if (version !== CACHE_VERSION || raw === null || typeof raw !== 'object') return entries;
  for (const [key, value] of Object.entries(raw)) {
    const r = runResponseSchema.safeParse(value);
    if (r.success) entries.set(key, r.data);
  }
  return entries;
}

export function openRunCache(file: string): RunCache {
  const loaded = readEntries(file);
  const used = new Map<string, RunResponse>();
  return {
    get(key) {
      const hit = loaded.get(key);
      if (hit !== undefined) used.set(key, hit);
      return hit;
    },
    set(key, resp) {
      loaded.set(key, resp);
      used.set(key, resp);
    },
    save() {
      mkdirSync(dirname(file), { recursive: true });
      const tmp = `${file}.tmp-${process.pid}`;
      writeFileSync(tmp, stableStringify({ version: CACHE_VERSION, entries: Object.fromEntries(used) }, 2));
      renameSync(tmp, file);
    },
  };
}
