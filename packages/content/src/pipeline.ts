import type { Book, ChapterId, ContentBundle } from '@clg/core';
import { expandAll } from './expand/expand.ts';
import type { ContentIssue } from './issues.ts';
import { assembleBundle, withoutBooks } from './build/assemble.ts';
import { loadBooks } from './source/load.ts';
import { evaluate } from './verify/evaluate.ts';
import { planJobs } from './verify/jobs.ts';
import { runJobs } from './verify/pool.ts';
import type { DisposableRunner } from './verify/pool.ts';
import type { RunCache } from './verify/cache.ts';
import { checkBalance } from './verify/balance.ts';
import { checkBundleParticles, checkParticles } from './verify/particles.ts';
import { checkSyntax } from './verify/syntax.ts';
import { checkStructure } from './verify/structure.ts';
import { checkWidth } from './verify/width.ts';

export interface BuildOptions {
  booksDir: string;
  createRunner: () => DisposableRunner;
  concurrency: number;
  /** Makes what C++ programs need compiled ahead. Without it each one takes seconds, and many at once run out of time. */
  beforeCpp: () => Promise<unknown>;
  cache?: RunCache;
  /** Keeps the books still being written in the bundle, to play them while writing. */
  keepDraftBooks?: boolean;
  onProgress?: (done: number, total: number) => void;
}

export interface BuildResult {
  bundle: ContentBundle | null;
  issues: ContentIssue[];
  drafts: ChapterId[];
  /** The books left out of the bundle because they are still being written. */
  leftOut: Book[];
  stats: { jobs: number; executed: number; cached: number };
}

export async function buildContent(opts: BuildOptions): Promise<BuildResult> {
  const { content, issues: loadIssues } = loadBooks(opts.booksDir);
  const drafts = content.chapters.filter((c) => c.draft).map((c) => c.chapter.id);
  if (loadIssues.some((i) => i.level === 'error')) {
    return { bundle: null, issues: loadIssues, drafts, leftOut: [], stats: { jobs: 0, executed: 0, cached: 0 } };
  }

  const particleIssues = checkParticles(content);
  const { expanded, issues: expandIssues } = expandAll(content);
  const syntaxIssues = checkSyntax(content, expanded);
  const jobs = planJobs(content, expanded);
  const { results, executed, cached } = await runJobs(jobs, {
    createRunner: opts.createRunner,
    concurrency: opts.concurrency,
    beforeCpp: opts.beforeCpp,
    ...(opts.cache === undefined ? {} : { cache: opts.cache }),
    ...(opts.onProgress === undefined ? {} : { onProgress: opts.onProgress }),
  });
  opts.cache?.save();

  const evaluation = evaluate(content, expanded, results);
  const assembled = assembleBundle(content, evaluation);
  const issues = [...loadIssues, ...particleIssues, ...expandIssues, ...syntaxIssues, ...evaluation.issues, ...assembled.issues];
  if (assembled.bundle !== null) {
    issues.push(
      ...checkStructure(assembled.bundle, new Set(drafts)),
      ...checkWidth(assembled.bundle),
      ...checkBalance(assembled.bundle, new Set(drafts)),
      ...checkBundleParticles(assembled.bundle),
    );
  }

  // Left out last: a book still being written is checked like the others, only not shipped.
  const leftOut = opts.keepDraftBooks === true ? [] : content.books.filter((b) => b.draft).map((b) => b.book);
  const shipped = assembled.bundle === null ? null : withoutBooks(assembled.bundle, new Set(leftOut.map((b) => b.id)));
  if (assembled.bundle !== null && shipped === null) issues.push({ level: 'error', where: opts.booksDir, message: '번들에 넣을 책이 없습니다' });

  const failed = issues.some((i) => i.level === 'error');
  return {
    bundle: failed ? null : shipped,
    issues,
    drafts,
    leftOut,
    stats: { jobs: jobs.length, executed, cached },
  };
}
