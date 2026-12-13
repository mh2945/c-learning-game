import { createHash } from 'node:crypto';
import { bookIdOf, contentBundleSchema } from '@clg/core';
import type { BookId, BossId, ContentBundle } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import type { LoadedContent } from '../source/load.ts';
import { stableStringify } from '../util/stable-json.ts';
import type { Evaluation } from '../verify/evaluate.ts';

/** `contentHash`를 뺀 번들 본문의 sha256(hex). */
export function computeContentHash(body: Omit<ContentBundle, 'contentHash'>): string {
  return createHash('sha256').update(stableStringify(body)).digest('hex');
}

export function assembleBundle(
  content: LoadedContent,
  evaluation: Evaluation,
): { bundle: ContentBundle | null; issues: ContentIssue[] } {
  const bosses: Record<BossId, ContentBundle['bosses'][BossId]> = {};
  for (const [id, located] of Object.entries(content.bosses)) bosses[id] = located.value;

  const draft = {
    formatVersion: 1 as const,
    contentHash: '',
    books: content.books.map((b) => b.book),
    chapters: content.chapters.map((c) => c.chapter),
    templates: evaluation.templates,
    missions: evaluation.missions,
    bosses,
  };
  const parsed = contentBundleSchema.safeParse(draft);
  if (!parsed.success) {
    return {
      bundle: null,
      issues: parsed.error.issues.map((i) => ({
        level: 'error' as const,
        where: i.path.join('.'),
        message: i.message,
      })),
    };
  }
  const { contentHash: _unused, ...body } = parsed.data;
  return { bundle: { ...body, contentHash: computeContentHash(body) }, issues: [] };
}

/** `bundle` without those books and everything in them; null when no book is left. */
export function withoutBooks(bundle: ContentBundle, out: ReadonlySet<BookId>): ContentBundle | null {
  const stays = (id: string): boolean => !out.has(bookIdOf(id));
  const kept = <T>(record: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(record).filter(([id]) => stays(id)));
  const { contentHash: _unused, ...all } = bundle;
  const body = {
    ...all,
    books: all.books.filter((b) => stays(b.id)),
    chapters: all.chapters.filter((c) => stays(c.id)),
    templates: kept(all.templates),
    missions: kept(all.missions),
    bosses: kept(all.bosses),
  };
  return body.books.length === 0 ? null : { ...body, contentHash: computeContentHash(body) };
}
