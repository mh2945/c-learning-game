import {
  applyQuizResult,
  fixedClock,
  newSave,
  type Clock,
  type ContentBundle,
  type SaveData,
  type StreakState,
} from '@clg/core';
import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import type { Screen } from '../../state/store.ts';
import { makeTestBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const REVIEW: Screen = { name: 'review' };
/** The day after TEST_NOW: the quiz passed on TEST_NOW comes up for review. */
const NEXT_DAY = '2026-12-07T09:00:00';
const QUIZ_TEMPLATES = ['c01-q-mcq', 'c01-q-predict', 'c01-q-fill', 'c01-q-bug'];
const CONCEPT_OF: Record<string, string> = {
  'c01-q-mcq': 'printf 출력',
  'c01-q-predict': 'printf 출력',
  'c01-q-fill': 'printf 출력',
  'c01-q-bug': '주석',
};

const EMPTY = '오늘 복습할 문항이 없습니다. 통과한 퀴즈의 문항은 다음 날부터 복습에 나옵니다.';
const FINISHED = '오늘 복습을 마쳤습니다. 내일 다시 오십시오.';
const WRONG = '오답입니다. 이 문항은 상자 1로 돌아갑니다.';
const SHIELD = '보호권을 받았습니다.';

/**
 * A save that passed the quiz on TEST_NOW with every answer right (each card in box 2, due two days
 * later), then has `totalXp` and the streak set as given.
 */
function passedQuiz(opts: { totalXp?: number; streak?: StreakState } = {}): SaveData {
  const clock = fixedClock(TEST_NOW);
  const save = newSave(TEST_PLAYER, 'mudang', clock);
  const answers = QUIZ_TEMPLATES.map((templateId) => ({
    item: { templateId, variantIndex: 0, optionOrder: null },
    correct: true,
  }));
  const { save: passed } = applyQuizResult(
    { ...save, progress: { ...save.progress, completedNodes: ['c01-lesson-a'] } },
    { bundle: makeTestBundle(), now: clock.now() },
    'c01-quiz-a',
    answers,
  );
  return {
    ...passed,
    player: { ...passed.player, totalXp: opts.totalXp ?? 0 },
    review: { ...passed.review, streak: opts.streak ?? passed.review.streak },
  };
}

function renderReview(opts: { save?: SaveData; now?: string; clock?: Clock } = {}) {
  const rendered = renderApp(<App />, { screen: REVIEW, ...opts });
  return { ...rendered, bundle: rendered.store.context().bundle };
}

function currentSave(store: { getState(): { save: SaveData | null } }): SaveData {
  const save = store.getState().save;
  if (save === null) throw new Error('no save');
  return save;
}

function question(): HTMLElement {
  const el = document.querySelector<HTMLElement>('[data-template-id]');
  if (el === null) throw new Error('no question on screen');
  return el;
}

/** Answers the question on screen right or wrong, reading the answer from the bundle. */
async function answer(user: UserEvent, bundle: ContentBundle, right: boolean): Promise<void> {
  const { templateId, variantIndex } = question().dataset;
  const variant = bundle.templates[templateId ?? '']?.variants[Number(variantIndex)];
  if (variant === undefined) throw new Error(`no variant ${templateId}#${variantIndex}`);
  const q = within(question());
  switch (variant.type) {
    case 'mcq':
    case 'fill-blank': {
      const pick = right ? variant.answer : (variant.answer + 1) % variant.options.length;
      const option = question().querySelector<HTMLElement>(`[data-original-index="${pick}"]`);
      if (option === null) throw new Error(`no option ${pick}`);
      await user.click(option);
      return;
    }
    case 'predict-output':
      await user.type(q.getByRole('textbox', { name: '출력' }), right ? variant.expected.replace(/\n+$/, '') : 'x');
      await user.click(q.getByRole('button', { name: '답하기' }));
      return;
    case 'find-bug': {
      const line = right ? variant.bugLine : variant.bugLine === 1 ? 2 : 1;
      await user.click(q.getByRole('button', { name: `${line}행` }));
      await user.click(q.getByRole('button', { name: '이 줄이 틀렸습니다' }));
      return;
    }
  }
}

/** Answers every question left, each right (or each wrong), going on after each; the templates shown. */
async function answerAll(user: UserEvent, bundle: ContentBundle, right = true): Promise<string[]> {
  const shown: string[] = [];
  for (let i = 0; i < 10 && document.querySelector('[data-template-id]') !== null; i++) {
    shown.push(question().dataset.templateId ?? '');
    await answer(user, bundle, right);
    await user.click(screen.getByRole('button', { name: '다음' }));
  }
  return shown;
}

/** The panel's 지도로 (the top bar has one too): the one carrying data-autofocus. */
function panelToMap(): HTMLElement {
  const button = screen.getAllByRole('button', { name: '지도로' }).find((b) => b.hasAttribute('data-autofocus'));
  if (button === undefined) throw new Error('no 지도로 in a panel');
  return button;
}

/** The screen's own live line (the question view has another, for its verdict). */
function newsLine(): HTMLElement {
  const lines = [...document.querySelectorAll<HTMLElement>('main [aria-live="polite"]')].filter(
    (el) => el.closest('[data-template-id]') === null,
  );
  expect(lines).toHaveLength(1);
  return lines[0] as HTMLElement;
}

describe('ReviewScreen', () => {
  it('shows an empty quest on a new save, with the way back to the map', async () => {
    const { user, store } = renderReview();
    expect(currentSave(store).review.quest).toEqual({ date: '2026-12-06', templateIds: [], answered: [] });
    expect(screen.getByRole('heading', { level: 1, name: '오늘의 복습' })).toBeInTheDocument();
    expect(screen.getByText(EMPTY)).toBeInTheDocument();
    expect(screen.getByText('오늘의 문항 0개')).toBeInTheDocument();
    expect(document.querySelector('[data-template-id]')).toBeNull();

    const toMap = panelToMap();
    expect(toMap).toHaveFocus();
    expect(toMap).toHaveAccessibleDescription(EMPTY);
    await user.click(toMap);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('sets the quest the day after a quiz, shows each box, and stamps the day when all are answered', async () => {
    const { user, store, bundle } = renderReview({ now: NEXT_DAY, save: passedQuiz() });
    const apply = vi.spyOn(store, 'apply');
    const quest = currentSave(store).review.quest;
    expect(quest?.date).toBe('2026-12-07');
    expect(quest?.templateIds).toHaveLength(4);

    // The first question takes the focus, so the number keys work with no Tab; the slip tells the day.
    expect(question()).toHaveFocus();
    expect(screen.getByText('연속 학습 0일')).toBeInTheDocument();
    expect(screen.getByText('보호권 0개')).toBeInTheDocument();
    expect(screen.getByText('오늘의 문항 4개')).toBeInTheDocument();
    // Mounted and empty from the start, so the streak line is heard when it comes.
    const news = newsLine();
    expect(news).toBeEmptyDOMElement();

    const shown: string[] = [];
    for (let n = 0; n < 4; n++) {
      const templateId = question().dataset.templateId ?? '';
      shown.push(templateId);
      const q = within(question());
      expect(q.getByText('상자 2')).toBeInTheDocument();
      expect(q.getByText(CONCEPT_OF[templateId] ?? '')).toBeInTheDocument();
      await answer(user, bundle, true);
      expect(newsLine()).toBe(news);
      expect(news).toBeEmptyDOMElement();
      await user.click(screen.getByRole('button', { name: '다음' }));
    }
    expect(shown.toSorted()).toEqual(QUIZ_TEMPLATES.toSorted());

    expect(apply).toHaveBeenCalledTimes(4);
    const save = currentSave(store);
    expect(save.player.totalXp).toBe(4 * 5);
    expect(save.review.streak).toEqual({ count: 1, best: 1, lastCompleted: '2026-12-07', shields: 0 });
    expect(Object.values(save.review.cards).map((card) => card.box)).toEqual([3, 3, 3, 3]);

    expect(newsLine()).toBe(news);
    expect(news).toHaveTextContent('연속 학습 1일이 되었습니다.');
    expect(news).not.toHaveTextContent(SHIELD);
    expect(screen.getByRole('heading', { level: 2, name: '완료' })).toBeInTheDocument();
    expect(screen.getByText('연속 학습 1일')).toBeInTheDocument();
    expect(store.getState().levelUp).toBeNull();

    const toMap = panelToMap();
    expect(toMap).toHaveFocus();
    await user.click(toMap);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('answers the first question by number key, with no Tab', async () => {
    // A quest of one choice question, set for the day, so the first question is that one.
    const base = passedQuiz();
    const save = { ...base, review: { ...base.review, quest: { date: '2026-12-07', templateIds: ['c01-q-mcq'], answered: [] } } };
    const { user } = renderReview({ now: NEXT_DAY, save });
    expect(question()).toHaveFocus();
    const options = question().querySelector('.question__options');
    expect(options).not.toBeNull();
    await user.keyboard('2');
    const buttons = options?.querySelectorAll('button') ?? [];
    expect(buttons[1]).toHaveAttribute('data-mark');
    expect(buttons[0]).toBeDisabled();
  });

  it('says a wrong answer sends its card back to box 1, for no XP', async () => {
    const { user, store, bundle } = renderReview({ now: NEXT_DAY, save: passedQuiz() });
    const templateId = question().dataset.templateId ?? '';
    await answer(user, bundle, false);

    expect(screen.getByText(WRONG)).toBeInTheDocument();
    expect(screen.queryByText(/복습에 넣었습니다/)).toBeNull();
    const save = currentSave(store);
    expect(save.review.cards[templateId]?.box).toBe(1);
    expect(save.review.quest?.answered).toEqual([templateId]);
    expect(save.player.totalXp).toBe(0);
  });

  it('shows box 1 for a template that has no card yet', () => {
    const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
    renderReview({ save: { ...save, progress: { ...save.progress, completedNodes: ['c01-lesson-a', 'c01-quiz-a'] } } });
    expect(within(question()).getByText('상자 1')).toBeInTheDocument();
  });

  it('gives a shield when the quest makes a seventh day in a row', async () => {
    const streak: StreakState = { count: 6, best: 6, lastCompleted: '2026-12-06', shields: 0 };
    const { user, store, bundle } = renderReview({ now: NEXT_DAY, save: passedQuiz({ streak }) });
    expect(screen.getByText('연속 학습 6일')).toBeInTheDocument();
    expect(screen.getByText('보호권 0개')).toBeInTheDocument();
    const news = newsLine();

    await answerAll(user, bundle, false);

    expect(currentSave(store).review.streak).toEqual({ count: 7, best: 7, lastCompleted: '2026-12-07', shields: 1 });
    expect(news).toHaveTextContent(`연속 학습 7일이 되었습니다. ${SHIELD}`);
    expect(screen.getByText('보호권 1개')).toBeInTheDocument();
  });

  it('says the day is done when it is opened again, with how many come tomorrow', async () => {
    const { user, store, bundle } = renderReview({ now: NEXT_DAY, save: passedQuiz() });
    await answerAll(user, bundle);
    await user.click(panelToMap());
    await user.click(screen.getByRole('button', { name: '오늘의 복습 (남은 0)' }));
    expect(store.getState().screen).toEqual({ name: 'review' });

    expect(screen.getByText(FINISHED)).toBeInTheDocument();
    expect(screen.getByText('내일 나올 문항: 4개')).toBeInTheDocument();
    expect(document.querySelector('[data-template-id]')).toBeNull();
    expect(screen.queryByRole('heading', { name: '완료' })).toBeNull();
    expect(newsLine()).toBeEmptyDOMElement();
    const toMap = panelToMap();
    expect(toMap).toHaveFocus();
    expect(toMap).toHaveAccessibleDescription(`${FINISHED} 내일 나올 문항: 4개`);
  });

  it('raises the level when the review XP crosses it', async () => {
    const { user, store, bundle } = renderReview({ now: NEXT_DAY, save: passedQuiz({ totalXp: 45 }) });
    await answer(user, bundle, true);
    expect(currentSave(store).player.totalXp).toBe(50);
    expect(store.getState().levelUp).toBe(2);
    expect(screen.getByRole('dialog', { name: '레벨이 올랐습니다. 이제 레벨 2입니다.' })).toBeInTheDocument();

    // No panel is up yet, so closing the dialog gives the focus back to the question's "다음".
    await user.click(screen.getByRole('button', { name: '계속하기' }));
    expect(store.getState().levelUp).toBeNull();
    expect(screen.getByRole('button', { name: '다음' })).toHaveFocus();
  });

  it('loses only the answer given past midnight, then goes on with the new day', async () => {
    let now = '2026-12-07T23:59:00';
    const clock: Clock = { now: () => new Date(now) };
    const quested = passedQuiz();
    const save: SaveData = {
      ...quested,
      review: {
        ...quested.review,
        quest: { date: '2026-12-07', templateIds: QUIZ_TEMPLATES, answered: QUIZ_TEMPLATES.slice(0, 3) },
      },
    };
    const { user, store, bundle } = renderReview({ clock, save });
    expect(question().dataset.templateId).toBe('c01-q-bug');
    const before = currentSave(store);

    now = '2026-12-08T00:01:00';
    await answer(user, bundle, true);
    // Core refuses an answer to another day's quest: nothing is recorded, and nothing is finished.
    expect(currentSave(store)).toBe(before);
    await user.click(screen.getByRole('button', { name: '다음' }));

    expect(screen.queryByRole('heading', { name: '완료' })).toBeNull();
    expect(newsLine()).toBeEmptyDOMElement();
    const after = currentSave(store);
    expect(after.review.streak).toEqual(before.review.streak);
    expect(after.player.totalXp).toBe(0);
    // The new day's quest, asking the same template afresh: a new question, not the answered one.
    expect(after.review.quest).toEqual({ date: '2026-12-08', templateIds: expect.any(Array), answered: [] });
    expect(after.review.quest?.templateIds).toHaveLength(4);
    expect(screen.getByText('오늘의 문항 4개')).toBeInTheDocument();
    expect(question().dataset.templateId).toBe('c01-q-bug');
    expect(question()).toHaveFocus();
    expect(screen.queryByRole('button', { name: '다음' })).toBeNull();
  });
});
