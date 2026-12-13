import { describe, expect, it } from 'vitest';
import { bookOf, booksInOrder, chaptersInOrder, chaptersOf, latestBook } from './books.ts';
import { fixedClock } from './ports.ts';
import { newSave } from './save/save.ts';
import type { SaveData } from './save/schema.ts';
import { contentBundleSchema } from './schema/content.ts';
import { bookIdOf } from './schema/ids.ts';
import { makeBundle, makeTwoBooks } from './test-fixtures.ts';
import { allNodes, openNodes } from './unlock.ts';

const two = makeTwoBooks();

describe('books', () => {
  it('reads the book off the letters of any id', () => {
    expect(['c01', 'c01.printf', 'cpp01-lesson-1', 'cpp01-q-size'].map(bookIdOf)).toEqual(['c', 'c', 'cpp', 'cpp']);
  });

  it('puts the books, and the chapters within each, in reading order', () => {
    expect(booksInOrder(two).map((b) => b.id)).toEqual(['c', 'cpp']);
    expect(chaptersInOrder(two).map((c) => c.id)).toEqual(['c01', 'c02', 'cpp01']);
    expect(chaptersOf(two, 'cpp').map((c) => c.id)).toEqual(['cpp01']);
    expect(chaptersOf(two, 'py')).toEqual([]);
  });

  it('finds the book of an id, and none for a book the bundle does not have', () => {
    expect(bookOf(two, 'cpp01-lesson-1')?.title).toBe('C++ 비급서');
    expect(bookOf(two, 'py01-lesson-1')).toBeUndefined();
  });

  it('opens the first node of every book from the start', () => {
    expect(openNodes(allNodes(two), new Set())).toEqual(['c01-lesson-1', 'cpp01-lesson-1']);
  });
});

describe('the bundle schema', () => {
  const messages = (bundle: unknown): string[] => {
    const r = contentBundleSchema.safeParse(bundle);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };

  it('takes one book and two', () => {
    expect(messages(makeBundle())).toEqual([]);
    expect(messages(two)).toEqual([]);
  });

  it('refuses a chapter whose book is not there', () => {
    expect(messages({ ...two, books: makeBundle().books })).toEqual(["장 'cpp01'의 권이 books에 없습니다"]);
  });

  it('refuses a milestone that is no chapter of the book', () => {
    const [cpp, c] = two.books;
    expect(messages({ ...two, books: [cpp, { ...c, small: 'cpp01' }] })).toEqual(["권 'c'의 장이 아닙니다: cpp01"]);
    expect(messages({ ...two, books: [cpp, { ...c, great: 'c22' }] })).toEqual(["권 'c'의 장이 아닙니다: c22"]);
  });

  it('refuses two books with one id or one place', () => {
    const [cpp, c] = two.books;
    expect(messages({ ...two, books: [cpp, c, { ...c, order: 3 }] })).toEqual(['권의 id가 겹칩니다: c']);
    expect(messages({ ...two, books: [cpp, { ...c, order: 2 }] })).toEqual(['같은 order를 쓰는 권이 있습니다: 2']);
  });
});

describe('latestBook', () => {
  const saveWith = (progress: Partial<SaveData['progress']>): SaveData => {
    const save = newSave('견습생', 'mudang', fixedClock('2026-12-13T09:00:00.000Z'));
    return { ...save, progress: { ...save.progress, ...progress } };
  };

  it('is the book of the node finished last', () => {
    expect(latestBook(two, saveWith({ completedNodes: ['cpp01-lesson-1', 'c01-lesson-1'] })).id).toBe('c');
    expect(latestBook(two, saveWith({ completedNodes: ['c01-lesson-1', 'cpp01-lesson-1'] })).id).toBe('cpp');
  });

  it('passes over a book the bundle does not have', () => {
    expect(latestBook(two, saveWith({ completedNodes: ['cpp01-lesson-1', 'py01-lesson-1'] })).id).toBe('cpp');
  });

  it('goes by the prologue seen last while no node is done, and else is the first book', () => {
    expect(latestBook(two, saveWith({ seenPrologues: ['c01', 'cpp01'] })).id).toBe('cpp');
    expect(latestBook(two, saveWith({})).id).toBe('c');
    expect(latestBook(two, null).id).toBe('c');
  });
});
