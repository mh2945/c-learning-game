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
