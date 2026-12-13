import { fixedClock, newSave, type SaveData } from '@clg/core';
import { act, cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import { makeBundleWithEnding, makeBundleWithPrologues, makeTwoBookBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const C01_ALL = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node'];
const ALL_DONE = [...C01_ALL, 'c02-lesson-a'];
const LOCKED_CHAPTER = '잠긴 장은 앞 장의 보스를 물리치면 열립니다.';
const ALL_CHAPTERS_DONE = '이 책의 모든 장을 마쳤습니다. 복습으로 숙련도를 올리십시오.';

function saveWith(completedNodes: string[], patch: Partial<SaveData['progress']> = {}): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes, ...patch } };
}

function renderMap(save: SaveData = saveWith([])) {
  return renderApp(<App />, { save, screen: { name: 'map' } });
}

const node = (name: string): HTMLElement => screen.getByRole('button', { name });
const detail = (): HTMLElement => screen.getByRole('complementary', { name: '노드 상세' });
const index = (): HTMLElement => screen.getByRole('navigation', { name: '차례' });
const startButton = (): HTMLElement => within(detail()).getByRole('button', { name: '시작하기' });

describe('WorldMapScreen', () => {
  it('titles the screen and focuses the title', () => {
    renderMap();
    expect(screen.getByRole('heading', { level: 1, name: '지도' })).toHaveFocus();
  });

  it('offers only unlocked nodes', async () => {
    const { user, store } = renderMap();
    await user.click(node('출력 퀴즈, 퀴즈, 잠김'));
    expect(within(detail()).getByRole('heading', { name: '출력 퀴즈' })).toBeInTheDocument();
    expect(startButton()).toBeDisabled();
    expect(within(detail()).getByText('먼저 끝낼 노드: 첫 출력')).toBeInTheDocument();
    expect(startButton()).toHaveAccessibleDescription('먼저 끝낼 노드: 첫 출력');

    await user.click(startButton());
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('starts an open node on its own screen', async () => {
    const { user, store } = renderMap();
    await user.click(node('첫 출력, 레슨, 열림'));
    expect(startButton()).toBeEnabled();
    await user.click(startButton());
    expect(store.getState().screen).toEqual({ name: 'lesson', nodeId: 'c01-lesson-a' });
  });

  it("opens the chapter's prologue first when it was never seen", async () => {
    const { user, store } = renderApp(<App />, {
      save: saveWith([]),
      screen: { name: 'map' },
      bundle: makeBundleWithPrologues(),
    });
    await user.click(node('첫 출력, 레슨, 열림'));
    await user.click(startButton());
    expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: 'c01', next: 'c01-lesson-a', replay: false });
    expect(screen.getByRole('heading', { level: 1, name: '첫 장의 서막' })).toBeInTheDocument();
  });

  it("replays the open chapter's prologue, which leaves the save as it is", async () => {
    const save = saveWith([], { seenPrologues: ['c01'] });
    const { user, store } = renderApp(<App />, { save, screen: { name: 'map' }, bundle: makeBundleWithPrologues() });
    const before = store.getState().save;
    await user.click(screen.getByRole('button', { name: '서막 다시 보기' }));
    expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: 'c01', next: 'map', replay: true });
    await user.click(screen.getByRole('button', { name: '건너뛰기' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(store.getState().save?.progress).toEqual(before?.progress);
  });

  it("offers a chapter's ending only once its boss is beaten", async () => {
    const open = { seenPrologues: ['c01'] };
    const bundle = makeBundleWithEnding();
    renderApp(<App />, { save: saveWith(C01_ALL.slice(0, 3), open), screen: { name: 'map' }, bundle });
    expect(screen.queryByRole('button', { name: '맺음말 다시 보기' })).toBeNull();
    cleanup();

    const { user, store } = renderApp(<App />, { save: saveWith(C01_ALL, open), screen: { name: 'map' }, bundle });
    // Chapter 2 is the open one now; chapter 1 opens from the contents.
    expect(screen.queryByRole('button', { name: '맺음말 다시 보기' })).toBeNull();
    await user.click(within(index()).getByRole('button', { name: /^1장/ }));
    await user.click(screen.getByRole('button', { name: '맺음말 다시 보기' }));
    expect(store.getState().screen).toEqual({ name: 'epilogue', chapterId: 'c01' });
  });

  it('offers no prologue replay for a chapter without one', () => {
    renderMap();
    expect(screen.queryByRole('button', { name: '서막 다시 보기' })).toBeNull();
  });

  it('names each node by title, kind and status', () => {
    renderMap();
    expect(node('첫 출력, 레슨, 열림')).toBeInTheDocument();
    expect(node('출력 퀴즈, 퀴즈, 잠김')).toBeInTheDocument();
    expect(node('첫 미션, 미션, 잠김')).toBeInTheDocument();
    expect(node('무성객 토벌, 보스, 잠김')).toBeInTheDocument();
  });

  it('calls a finished lesson done and opens the quiz after it', () => {
    renderMap(saveWith(['c01-lesson-a']));
    expect(node('첫 출력, 레슨, 완료')).toBeInTheDocument();
    expect(node('출력 퀴즈, 퀴즈, 열림')).toBeInTheDocument();
  });

  it('marks the next node, and shows it in the detail until another is chosen', () => {
    renderMap(saveWith(['c01-lesson-a']));
    const next = node('출력 퀴즈, 퀴즈, 열림');
    expect(within(next).getByText('다음')).toBeInTheDocument();
    expect(next).toHaveAccessibleDescription('다음');
    expect(screen.getAllByText('다음')).toHaveLength(1);
    expect(next).toHaveAttribute('aria-current', 'true');
    expect(within(detail()).getByRole('heading', { name: '출력 퀴즈' })).toBeInTheDocument();
  });

  it('moves focus along the lines with the arrow keys and selects with Enter', async () => {
    const { user } = renderMap(saveWith(['c01-lesson-a']));
    const lesson = node('첫 출력, 레슨, 완료');
    const quiz = node('출력 퀴즈, 퀴즈, 열림');
    expect(quiz).toHaveAttribute('tabindex', '0');
    expect(lesson).toHaveAttribute('tabindex', '-1');

    act(() => lesson.focus());
    await user.keyboard('{ArrowRight}');
    expect(quiz).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    const mission = node('첫 미션, 미션, 잠김');
    expect(mission).toHaveFocus();
    expect(mission).toHaveAttribute('tabindex', '0');
    expect(quiz).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{ArrowUp}');
    expect(mission).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(quiz).toHaveFocus();

    await user.keyboard('{ArrowLeft}{Enter}');
    expect(lesson).toHaveFocus();
    expect(within(detail()).getByRole('heading', { name: '첫 출력' })).toBeInTheDocument();
    expect(lesson).toHaveAttribute('aria-current', 'true');
  });

  it('announces the detail through one live region that stays mounted', async () => {
    const { user } = renderMap();
    const region = detail();
    expect(region).toHaveAttribute('aria-live', 'polite');
    await user.click(node('무성객 토벌, 보스, 잠김'));
    expect(detail()).toBe(region);
    expect(region).toHaveTextContent('무성객 토벌');
  });

  it('tells the reward of each kind and previews what a mission must print', async () => {
    const { user } = renderMap(saveWith(['c01-lesson-a', 'c01-quiz-a']));
    await user.click(node('출력 퀴즈, 퀴즈, 완료'));
    expect(detail()).toHaveTextContent('정답 1개마다 경험치 10');

    await user.click(node('첫 미션, 미션, 열림'));
    expect(detail()).toHaveTextContent('경험치 30, 경고 없이 통과하면 5 더');
    expect(within(detail()).getByText('출력해야 할 결과')).toBeInTheDocument();
    expect(detail().querySelector('pre.plate')?.textContent).toBe('hi\n');

    await user.click(node('무성객 토벌, 보스, 잠김'));
    expect(detail()).toHaveTextContent('경험치 100과 보상');
    expect(detail().querySelector('pre')).toBeNull();
  });

  it("shows each concept's mastery as a meter with its rounded number", () => {
    renderMap(saveWith([], { mastery: { 'c01.printf': 63.4 } }));
    const printf = screen.getByRole('meter', { name: 'printf 출력 숙련도' });
    expect(printf).toHaveAttribute('aria-valuemin', '0');
    expect(printf).toHaveAttribute('aria-valuemax', '100');
    expect(printf).toHaveAttribute('aria-valuenow', '63');
    expect(screen.getByText('63 / 100')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: '주석 숙련도' })).toHaveAttribute('aria-valuenow', '0');
  });

  it("sets today's review quest when it opens", () => {
    const { store } = renderMap();
    expect(store.getState().save?.review.quest?.date).toBe('2026-12-06');
  });

  it("keeps the save as it is when today's quest is already set", () => {
    const quested = saveWith([]);
    const today = { ...quested, review: { ...quested.review, quest: { date: '2026-12-06', templateIds: [], answered: [] } } };
    const { store } = renderMap(today);
    expect(store.getState().save).toEqual(today);
    expect(store.getState().saveStatus).toBe('saved');
  });

  it('counts the review questions left once a quiz is passed', async () => {
    const { user, store } = renderMap(saveWith(['c01-lesson-a', 'c01-quiz-a']));
    const review = screen.getByRole('button', { name: '오늘의 복습 (남은 4)' });
    await user.click(review);
    expect(store.getState().screen).toEqual({ name: 'review' });
  });

  it('leaves nothing to review on a new save', () => {
    renderMap();
    expect(screen.getByRole('button', { name: '오늘의 복습 (남은 0)' })).toBeInTheDocument();
  });

  it('shows the level, the experience meter and the streak, and opens the character', async () => {
    const save = saveWith([]);
    const { user, store } = renderMap({
      ...save,
      player: { ...save.player, totalXp: 60 },
      review: { ...save.review, streak: { count: 3, best: 3, lastCompleted: '2026-12-05', shields: 0 } },
    });
    expect(screen.getByText('레벨 2')).toBeInTheDocument();
    const xp = screen.getByRole('meter', { name: '경험치' });
    expect(xp).toHaveAttribute('aria-valuemin', '0');
    expect(xp).toHaveAttribute('aria-valuemax', '141');
    expect(xp).toHaveAttribute('aria-valuenow', '10');
    expect(screen.getByText('10 / 141')).toBeInTheDocument();
    expect(screen.getByText('연속 학습 3일')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '캐릭터' }));
    expect(store.getState().screen).toEqual({ name: 'character' });
  });

  it('lists every chapter under the open one, a locked one with no button', () => {
    renderMap();
    const rows = within(index()).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['1장 첫 장 0/4노드 4개 중 0개 완료', '2장 둘째 장 잠김']);
    expect(within(index()).getAllByRole('button')).toHaveLength(1);
    expect(within(index()).getByRole('button', { name: '1장 첫 장 노드 4개 중 0개 완료' })).toHaveAttribute('aria-current', 'true');
    expect(within(index()).getByText(LOCKED_CHAPTER)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^변수, / })).toBeNull();
    expect(screen.queryByText(ALL_CHAPTERS_DONE)).toBeNull();
  });

  it('opens the chapter of the next node, and another one from the list', async () => {
    const { user } = renderMap(saveWith(C01_ALL));
    expect(screen.queryByText(LOCKED_CHAPTER)).toBeNull();
    expect(node('변수, 레슨, 열림')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^첫 출력, / })).toBeNull();

    const c01 = within(index()).getByRole('button', { name: '1장 첫 장 완료' });
    expect(c01).not.toHaveAttribute('aria-current');
    await user.click(c01);
    expect(node('첫 출력, 레슨, 완료')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '1장 첫 장' })).toHaveFocus();
    expect(within(detail()).getByRole('heading', { name: '첫 출력' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^변수, / })).toBeNull();
    expect(within(index()).getByRole('button', { name: '1장 첫 장 완료' })).toHaveAttribute('aria-current', 'true');
    expect(within(index()).getByRole('button', { name: /^2장 둘째 장/ })).not.toHaveAttribute('aria-current');
  });

  it('sends the player back to the title when there is no save', async () => {
    const { user, store } = renderApp(<App />, { save: null, screen: { name: 'map' } });
    expect(screen.getByText('불러온 세이브가 없습니다. 타이틀에서 새로 시작하거나 세이브를 가져오십시오.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '타이틀로' }));
    expect(store.getState().screen).toEqual({ name: 'title' });
  });

  it('says every chapter is done once every node is', () => {
    renderMap(saveWith(ALL_DONE));
    expect(screen.getByText(ALL_CHAPTERS_DONE)).toBeInTheDocument();
    expect(screen.queryByText(LOCKED_CHAPTER)).toBeNull();
    expect(screen.queryByText('다음')).toBeNull();
  });

  describe('scrolls the chosen node into view', () => {
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    afterEach(() => {
      if (original === undefined) delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      else Object.defineProperty(Element.prototype, 'scrollIntoView', original);
    });

    function stubScroll() {
      const calls: { element: Element; options: unknown }[] = [];
      Object.defineProperty(Element.prototype, 'scrollIntoView', {
        configurable: true,
        writable: true,
        value: vi.fn(function (this: Element, options?: unknown) {
          calls.push({ element: this, options });
        }),
      });
      return calls;
    }

    it('on open and on each new choice, smoothly', async () => {
      const calls = stubScroll();
      const { user } = renderMap(saveWith(['c01-lesson-a']));
      const options = { block: 'nearest', inline: 'nearest', behavior: 'smooth' };
      expect(calls).toEqual([{ element: node('출력 퀴즈, 퀴즈, 열림'), options }]);

      await user.click(node('첫 출력, 레슨, 완료'));
      expect(calls).toHaveLength(2);
      expect(calls[1]).toEqual({ element: node('첫 출력, 레슨, 완료'), options });
    });

    it('without animation when motion is reduced', () => {
      const calls = stubScroll();
      const save = saveWith(['c01-lesson-a']);
      renderMap({ ...save, settings: { ...save.settings, reducedMotion: 'on' } });
      expect(calls).toHaveLength(1);
      expect(calls[0]?.options).toEqual({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    });
  });
});

describe('WorldMapScreen with several books', () => {
  const bundle = makeTwoBookBundle();

  it('shows the open book alone: its name, its chapters and its next node', () => {
    const { store } = renderApp(<App />, { save: saveWith(C01_ALL), screen: { name: 'map' }, bundle });
    expect(screen.getByRole('heading', { level: 1, name: 'C언어 비급서 지도' })).toBeInTheDocument();
    expect(within(index()).queryByText('1장 C++의 첫걸음')).toBeNull();

    act(() => store.openBook('cpp'));
    expect(screen.getByRole('heading', { level: 1, name: 'C++ 비급서 지도' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '1장 C++의 첫걸음' })).toBeInTheDocument();
    expect(within(index()).queryByText(/첫 장|둘째 장/)).toBeNull();
    expect(within(detail()).getByRole('heading', { name: '새 첫 출력' })).toBeInTheDocument();
  });

  it('says a book is finished for that book alone', () => {
    const { store } = renderApp(<App />, { save: saveWith(ALL_DONE), screen: { name: 'map' }, bundle });
    expect(screen.getByText(ALL_CHAPTERS_DONE)).toBeInTheDocument();
    act(() => store.openBook('cpp'));
    expect(screen.queryByText(ALL_CHAPTERS_DONE)).toBeNull();
  });

  it('does not call a book finished that is still being written', () => {
    renderApp(<App />, { save: saveWith(['cpp01-lesson-a', 'cpp01-mission-a', 'cpp01-boss-node']), screen: { name: 'map' }, bundle });
    expect(screen.queryByText(ALL_CHAPTERS_DONE)).toBeNull();
    expect(screen.getByText('지금까지 나온 장을 모두 마쳤습니다. 다음 장은 아직 쓰고 있습니다.')).toBeInTheDocument();
  });

  it('copes with a save from a book that is not here', () => {
    renderApp(<App />, { save: saveWith(['c01-lesson-a', 'py01-lesson-a'], { seenPrologues: ['py01'] }), screen: { name: 'map' }, bundle });
    expect(screen.getByRole('heading', { level: 1, name: 'C언어 비급서 지도' })).toBeInTheDocument();
    expect(within(detail()).getByRole('heading', { name: '출력 퀴즈' })).toBeInTheDocument();
  });
});
