import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { runResponseSchema, type RunRequest, type RunResponse } from '@clg/core';
import { CLANG_PACKAGE_VERSION, LIMITS } from '@clg/runner';
import { stableStringify } from '../util/stable-json.ts';

export const CACHE_VERSION = 1;

export function cacheKey(req: RunRequest, compiler: string = CLANG_PACKAGE_VERSION): string {
  const text = stableStringify({
    v: CACHE_VERSION,
    compiler,
    execTimeoutMs: LIMITS.execTimeoutMs,
    outputLimitBytes: LIMITS.outputLimitBytes,
    req,
  });
  return createHash('sha256').update(text).digest('hex');
}

/** Compiler-internal failures, timeouts and link errors depend on the machine, so they are not stored. */
export function isCacheable(resp: RunResponse): boolean {
  if (resp.results.some((r) => r.outcome === 'timeout')) return false;
  return resp.compile.ok || resp.compile.diagnostics.some((d) => d.line > 0);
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
