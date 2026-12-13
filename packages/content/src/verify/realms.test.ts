import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bookStage, chaptersOf, parseSave, realmOf } from '@clg/core';
import type { Book, ContentBundle, NodeId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { loadBooks } from '../source/load.ts';

// The books as they are written, with the saves players may hold: nobody loses a stage they have reached.
const { content } = loadBooks(fileURLToPath(new URL('../../../../books', import.meta.url)));
const bundle = {
  books: content.books.map((b) => b.book),
  chapters: content.chapters.map((c) => c.chapter),
} as unknown as ContentBundle;
const c = bundle.books.find((b) => b.id === 'c') as Book;

const completedIn = (version: number): ReadonlySet<NodeId> => {
  const r = parseSave(readFileSync(new URL(`../../../core/src/save/fixtures/save-v${version}.json`, import.meta.url), 'utf8'));
  if (!r.ok) throw new Error(r.error);
  return new Set(r.save.progress.completedNodes);
};

describe('the stages of C언어 비급서', () => {
  it('gives 소성 to the old save that finished chapters 1 to 6', () => {
    expect(bookStage(bundle, c, completedIn(2))).toBe('small');
    expect(realmOf(bundle, completedIn(2)).name).toBeNull();
  });

  it('gives 소성 at the boss of chapter 6 and 대성 at that of chapter 22, not before', () => {
    const through = (n: number): ReadonlySet<NodeId> =>
      new Set(chaptersOf(bundle, 'c').filter((ch) => ch.order <= n).flatMap((ch) => ch.nodes.map((node) => node.id)));
    expect([1, 5, 6, 21, 22].map((n) => bookStage(bundle, c, through(n)))).toEqual(['entered', 'entered', 'small', 'small', 'great']);
  });

  it('gives 대성 and the first realm to a save that finished all 22', () => {
    const all = new Set(chaptersOf(bundle, 'c').flatMap((ch) => ch.nodes.map((n) => n.id)));
    expect(bookStage(bundle, c, all)).toBe('great');
    expect(realmOf(bundle, all).name).toBe('일류');
  });
});
