import type { SaveData } from './save/schema.ts';
import type { Book, Chapter, ContentBundle } from './schema/content.ts';
import { bookIdOf, type BookId } from './schema/ids.ts';

/** The books in reading order. The bundle may list them in any. */
export function booksInOrder(bundle: ContentBundle): Book[] {
  return [...bundle.books].sort((a, b) => a.order - b.order);
}

/** The chapters of one book in reading order. */
export function chaptersOf(bundle: ContentBundle, bookId: BookId): Chapter[] {
  return bundle.chapters.filter((c) => bookIdOf(c.id) === bookId).sort((a, b) => a.order - b.order);
}

/** Every chapter: book by book, each in reading order. Chapters of two books share numbers, so `order` alone cannot sort them. */
export function chaptersInOrder(bundle: ContentBundle): Chapter[] {
  return booksInOrder(bundle).flatMap((book) => chaptersOf(bundle, book.id));
}

/** The book an id of any kind belongs to; undefined when the bundle does not have that book. */
export function bookOf(bundle: ContentBundle, id: string): Book | undefined {
  return bundle.books.find((book) => book.id === bookIdOf(id));
}

/**
 * The book the player was last in: that of the node finished last, else of the prologue seen last, else the first. A book
 * the bundle does not have is passed over. It needs nothing new in the save: both lists grow at their end.
 */
export function latestBook(bundle: ContentBundle, save: SaveData | null): Book {
  const ids = save === null ? [] : [...save.progress.seenPrologues, ...save.progress.completedNodes];
  const last = ids.findLast((id) => bookOf(bundle, id) !== undefined);
  const book = last === undefined ? booksInOrder(bundle)[0] : bookOf(bundle, last);
  if (book === undefined) throw new Error('the bundle has no book');
  return book;
}
