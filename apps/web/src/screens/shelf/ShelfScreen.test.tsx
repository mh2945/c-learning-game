import { fixedClock, newSave, type SaveData } from '@clg/core';
import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App.tsx';
import { makeTestBundle, makeTwoBookBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const C01_ALL = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node'];

function saveWith(completedNodes: string[]): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes } };
}

/** Two books; C is mastered at chapter 1's boss here, and C++ has no last chapter yet. */
function shelfBundle() {
  const bundle = makeTwoBookBundle();
  return { ...bundle, books: bundle.books.map((b) => (b.id === 'c' ? { ...b, great: 'c01' } : b)) };
}

const renderShelf = (completedNodes: string[], bundle = shelfBundle()) =>
  renderApp(<App />, { save: saveWith(completedNodes), screen: { name: 'shelf' }, bundle });
const book = (title: string): HTMLElement => screen.getByRole('listitem', { name: title });
const realm = (): HTMLElement => screen.getByRole('region', { name: '경지' });

describe('ShelfScreen', () => {
  it('titles the screen and lists the books in order', () => {
    renderShelf([]);
    expect(screen.getByRole('heading', { level: 1, name: '만권루' })).toHaveFocus();
    expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual(['C언어 비급서', 'C++ 비급서']);
  });

  it('tells a new player what leads to the first realm', () => {
    renderShelf([]);
    expect(realm()).toHaveTextContent('아직 대성한 책이 없습니다.');
    expect(realm()).toHaveTextContent('책 한 권을 대성하면 일류에 오릅니다.');
    expect(book('C언어 비급서')).toHaveTextContent('아직 펴지 않음');
    expect(book('C언어 비급서')).toHaveTextContent('2장 중 0장 완료');
  });

  it('names the realm of a mastered book, and promises no higher one that no book can give', () => {
    renderShelf(C01_ALL);
    expect(realm()).toHaveTextContent('경지: 일류');
    expect(realm()).toHaveTextContent('더 높은 경지는 아직 전해지지 않았습니다.');
    expect(book('C언어 비급서')).toHaveTextContent('대성');
    expect(book('C언어 비급서')).toHaveTextContent('2장 중 1장 완료');
  });

  it('says what one more book leads to', () => {
    const bundle = shelfBundle();
    renderShelf(C01_ALL, { ...bundle, books: bundle.books.map((b) => (b.id === 'cpp' ? { ...b, great: 'cpp01' } : b)) });
    expect(realm()).toHaveTextContent('책 한 권을 더 대성하면 절정에 오릅니다.');
  });

  it('keeps a book whose first chapter alone is written at 입문', () => {
    renderShelf(['cpp01-lesson-a', 'cpp01-boss-node']);
    expect(book('C++ 비급서')).toHaveTextContent('입문');
    expect(book('C++ 비급서')).not.toHaveTextContent('대성');
    expect(realm()).toHaveTextContent('아직 대성한 책이 없습니다.');
  });

  it('says which book is still being written, and which is better read first', () => {
    const first = 'C언어 비급서를 먼저 배우면 좋습니다. 이미 안다면 바로 펴도 됩니다.';
    const { store } = renderShelf([]);
    expect(book('C++ 비급서')).toHaveTextContent('아직 쓰고 있는 책입니다.');
    expect(book('C++ 비급서')).toHaveTextContent(first);
    expect(book('C언어 비급서')).not.toHaveTextContent('쓰고 있는');
    expect(book('C언어 비급서')).not.toHaveTextContent('먼저 배우면');

    // Nobody who has mastered C needs telling.
    act(() => void store.update((s) => ({ ...s, progress: { ...s.progress, completedNodes: C01_ALL } })));
    expect(book('C++ 비급서')).not.toHaveTextContent('먼저 배우면');
  });

  it('copes with a save from a book that is not here', () => {
    renderShelf(['py01-lesson-a', 'py01-boss-node']);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(realm()).toHaveTextContent('아직 대성한 책이 없습니다.');
  });

  it('says a book begun without a boss beaten is being studied', () => {
    renderShelf(['cpp01-lesson-a']);
    expect(book('C++ 비급서')).toHaveTextContent('수련 중');
    expect(book('C언어 비급서')).toHaveTextContent('아직 펴지 않음');
  });

  it("opens a book's map", async () => {
    const { user, store } = renderShelf([]);
    await user.click(within(book('C++ 비급서')).getByRole('button', { name: 'C++ 비급서 펴기' }));
    expect(store.getState()).toMatchObject({ bookId: 'cpp', screen: { name: 'map' } });
    expect(screen.getByRole('heading', { level: 1, name: 'C++ 비급서 지도' })).toHaveFocus();
  });

  it('is reached from the map, and leads back to it', async () => {
    const { user, store } = renderApp(<App />, { save: saveWith([]), screen: { name: 'map' } });
    await user.click(screen.getByRole('button', { name: '책 고르기' }));
    expect(screen.getByRole('heading', { level: 1, name: '만권루' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });
});

describe('a new game', () => {
  const start = async (bundle: ReturnType<typeof makeTestBundle>) => {
    const app = renderApp(<App />, { save: null, bundle });
    await app.user.click(screen.getByRole('button', { name: /^새로 시작하기/ }));
    await app.user.type(screen.getByRole('textbox'), TEST_PLAYER);
    await app.user.click(screen.getByRole('radio', { name: '무당' }));
    await app.user.click(screen.getByRole('button', { name: '시작하기' }));
    return app.store.getState().screen;
  };

  it('says on the title screen what comes first', () => {
    renderApp(<App />, { save: null, bundle: makeTwoBookBundle() });
    expect(screen.getByText('이름을 정하고 배울 책을 고릅니다.')).toBeInTheDocument();
    expect(screen.queryByText('이름을 정하고 1장부터 시작합니다.')).toBeNull();
  });

  it('goes straight into the only book', async () => {
    expect(await start(makeTestBundle())).toEqual({ name: 'map' });
  });

  it('begins at the shelf when there are books to choose from', async () => {
    expect(await start(makeTwoBookBundle())).toEqual({ name: 'shelf' });
  });
});
