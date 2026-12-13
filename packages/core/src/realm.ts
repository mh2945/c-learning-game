import { chaptersOf } from './books.ts';
import type { Book, ContentBundle } from './schema/content.ts';
import type { ChapterId, NodeId } from './schema/ids.ts';

/** How far a book is mastered: 입문, 소성 and 대성 on screen. */
export type BookStage = 'none' | 'entered' | 'small' | 'great';

/**
 * The stage the beaten bosses give: the first chapter's, then those of the book's `small` and `great` chapters. A book
 * still being written has no `great`, so finishing what there is of it is not mastery.
 */
export function bookStage(bundle: ContentBundle, book: Book, completed: ReadonlySet<NodeId>): BookStage {
  const chapters = chaptersOf(bundle, book.id);
  const beaten = (id: ChapterId | null | undefined): boolean =>
    chapters.some((c) => c.id === id && c.nodes.some((n) => n.kind === 'boss' && completed.has(n.id)));
  if (beaten(book.great)) return 'great';
  if (beaten(book.small)) return 'small';
  return beaten(chapters[0]?.id) ? 'entered' : 'none';
}

/** The realms, lowest first: one for each book mastered, and the last for every one after. */
export const REALMS = ['일류', '절정', '화경', '현경', '만류귀종'] as const;
export type RealmName = (typeof REALMS)[number];

export interface Realm {
  /** Books taken to 대성. */
  mastered: number;
  /** None before the first book is mastered. */
  name: RealmName | null;
  /** The one after it, while a book is left that can lead there. */
  next: RealmName | null;
}

/** The player's realm. It comes from the bosses they beat, so the save holds nothing new. */
export function realmOf(bundle: ContentBundle, completed: ReadonlySet<NodeId>): Realm {
  const mastered = bundle.books.filter((b) => bookStage(bundle, b, completed) === 'great').length;
  const written = bundle.books.filter((b) => b.great !== null).length;
  return {
    mastered,
    name: REALMS[Math.min(mastered, REALMS.length) - 1] ?? null,
    next: mastered < written ? (REALMS[mastered] ?? null) : null,
  };
}
