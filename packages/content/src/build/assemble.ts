import { createHash } from 'node:crypto';
import { contentBundleSchema } from '@clg/core';
import type { BossId, ContentBundle } from '@clg/core';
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
