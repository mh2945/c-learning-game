import { describe, expect, it } from 'vitest';
import { booksInOrder } from './books.ts';
import { REALMS, bookStage, realmOf } from './realm.ts';
import type { Book, ContentBundle } from './schema/content.ts';
import { makeBundle, makeTwoBooks } from './test-fixtures.ts';

const two = makeTwoBooks();
const [c, cpp] = booksInOrder(two) as [Book, Book];

/** Books `a`, `b`, ... of three chapters each, every chapter only a boss: 소성 in the second, 대성 in the last. */
function library(count: number): ContentBundle {
  const ids = Array.from({ length: count }, (_, i) => 'abcdefgh'[i] as string);
  return {
    ...makeBundle(),
    books: ids.map((id, i) => ({ id, order: i + 1, title: `${id} 비급서`, mark: id, small: `${id}02`, great: `${id}03`, assumes: [] })),
    chapters: ids.flatMap((id) =>
      [1, 2, 3].map((n) => ({
        id: `${id}0${n}`,
        order: n,
        title: 'x',
        concepts: [],
        nodes: [{ id: `${id}0${n}-end`, kind: 'boss' as const, title: 'x', requires: [], bossId: 'c01-boss' }],
      })),
    ),
  };
}
const great = (count: number): Set<string> => new Set(Array.from({ length: count }, (_, i) => `${'abcdefgh'[i]}03-end`));

describe('bookStage', () => {
  const one = library(1);
  const book = one.books[0] as Book;

  it.each([
    ['none', []],
    ['entered', ['a01-end']],
    ['small', ['a01-end', 'a02-end']],
    ['great', ['a01-end', 'a02-end', 'a03-end']],
  ])('is %s after %j', (stage, done) => {
    expect(bookStage(one, book, new Set(done))).toBe(stage);
  });

  it('does not count other nodes of the chapter', () => {
    expect(bookStage(two, c, new Set(['c01-lesson-1', 'c01-quiz-1', 'c01-mission-1']))).toBe('none');
  });

  it('keeps a book of which only the first chapter is written at the first stage', () => {
    expect(bookStage(two, cpp, new Set(['cpp01-boss-node']))).toBe('entered');
  });

  it('is none for a book without a chapter', () => {
    const empty: Book = { id: 'py', order: 3, title: 'Python 비급서', mark: 'Py', small: null, great: null, assumes: [] };
    expect(bookStage({ ...two, books: [...two.books, empty] }, empty, new Set(['cpp01-boss-node']))).toBe('none');
  });
});

describe('realmOf', () => {
  it('rises with each book mastered, whichever it is', () => {
    const six = library(6);
    expect([0, 1, 2, 3, 4, 5].map((n) => realmOf(six, great(n)).name)).toEqual([null, ...REALMS]);
    expect(realmOf(six, new Set(['d03-end']))).toEqual({ mastered: 1, name: '일류', next: '절정' });
  });

  it('stays at the top after the top', () => {
    expect(realmOf(library(6), great(6))).toEqual({ mastered: 6, name: '만류귀종', next: null });
  });

  it('promises the next one only while a book is left that can lead to it', () => {
    expect(realmOf(library(2), great(1)).next).toBe('절정');
    expect(realmOf(library(1), great(1))).toEqual({ mastered: 1, name: '일류', next: null });
    // C++ has no last chapter yet, so nobody can master it.
    const onlyCpp = { ...two, books: [cpp], chapters: two.chapters.filter((ch) => ch.id === 'cpp01') };
    expect(realmOf(onlyCpp, new Set(['cpp01-boss-node']))).toEqual({ mastered: 0, name: null, next: null });
  });
});
