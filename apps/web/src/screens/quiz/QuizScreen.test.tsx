import { fixedClock, newSave, type ContentBundle, type SaveData } from '@clg/core';
import { cleanup, screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import type { Screen } from '../../state/store.ts';
import { makeBundleWithPrologues } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const QUIZ: Screen = { name: 'quiz', nodeId: 'c01-quiz-a' };
const FAILED = '4문항 중 2개를 맞혔습니다. 80% 이상이면 통과입니다.';
const RETRY = '다른 문제로 다시 풀기';
const ALREADY_PASSED = '이미 통과한 퀴즈라 경험치는 없습니다.';

function saveWith(completedNodes: string[], totalXp = 0): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return { ...save, player: { ...save.player, totalXp }, progress: { ...save.progress, completedNodes } };
}

function renderQuiz(save: SaveData = saveWith(['c01-lesson-a'])) {
  return renderApp(<App />, { save, screen: QUIZ });
}

function question(): HTMLElement {
  const el = document.querySelector<HTMLElement>('[data-template-id]');
  if (el === null) throw new Error('no question on screen');
  return el;
}

/** Which variant of which template the question on screen shows. */
function shown(): { templateId: string; variantIndex: number } {
  const { templateId, variantIndex } = question().dataset;
  if (templateId === undefined || variantIndex === undefined) throw new Error('the question is not marked');
  return { templateId, variantIndex: Number(variantIndex) };
}

/** Answers the question on screen right or wrong, using the bundle the way the e2e helper does. */
async function answer(user: UserEvent, bundle: ContentBundle, right: boolean): Promise<void> {
  const { templateId, variantIndex } = shown();
  const variant = bundle.templates[templateId]?.variants[variantIndex];
  if (variant === undefined) throw new Error(`no variant ${templateId}#${variantIndex}`);
  const q = within(question());
  switch (variant.type) {
    case 'mcq':
    case 'fill-blank': {
      const pick = right ? variant.answer : (variant.answer + 1) % variant.options.length;
      const button = question().querySelector<HTMLElement>(`[data-original-index="${pick}"]`);
      if (button === null) throw new Error(`no option ${pick}`);
      await user.click(button);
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

/** Answers every question of the set in turn (true = right) and goes on after each. */
async function answerAll(user: UserEvent, bundle: ContentBundle, rights: boolean[]): Promise<void> {
  for (const right of rights) {
    await answer(user, bundle, right);
    await user.click(screen.getByRole('button', { name: '다음' }));
  }
}

const progress = (name: string): HTMLElement => screen.getByRole('list', { name });

describe('QuizScreen', () => {
  it('titles the screen with the quiz and starts at the first of four questions', () => {
    renderQuiz();
    expect(screen.getByRole('heading', { level: 1, name: '출력 퀴즈' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const cells = within(progress('4문항 중 1번째')).getAllByRole('listitem');
    expect(cells).toHaveLength(4);
    expect(cells[0]).toHaveAttribute('aria-current', 'step');
  });

  it('answers the first question by number key', async () => {
    // The set's order is random: enter again until the first question is a choice question.
    for (let attempt = 0; attempt < 40; attempt++) {
      const { user } = renderQuiz();
      expect(question()).toHaveFocus();
      const first = question().querySelector('.question__options');
      if (first !== null) {
        await user.keyboard('2');
        const buttons = first.querySelectorAll('button');
        expect(buttons[1]).toHaveAttribute('data-mark');
        expect(buttons[0]).toBeDisabled();
        return;
      }
      cleanup();
    }
    throw new Error('no choice question came first in 40 sets');
  });

  it('passes with every answer right: applyQuizResult once, 40 XP, and the way on to the mission', async () => {
    const { user, store } = renderQuiz();
    const apply = vi.spyOn(store, 'apply');
    const { bundle } = store.context();
    const seen = new Set<string>();

    for (let n = 1; n <= 4; n++) {
      expect(progress(`4문항 중 ${n}번째`)).toBeInTheDocument();
      seen.add(shown().templateId);
      await answer(user, bundle, true);
      expect(within(progress(`4문항 중 ${n}번째`)).getAllByRole('listitem')[n - 1]).toHaveTextContent('맞음');
      if (n < 4) {
        await user.click(screen.getByRole('button', { name: '다음' }));
        // The next question takes the focus the pressed button had.
        expect(question()).toHaveFocus();
      } else {
        await user.dblClick(screen.getByRole('button', { name: '다음' }));
      }
    }
    expect(seen).toEqual(new Set(['c01-q-mcq', 'c01-q-predict', 'c01-q-fill', 'c01-q-bug']));

    expect(apply).toHaveBeenCalledTimes(1);
    const save = store.getState().save;
    expect(save?.progress.completedNodes).toContain('c01-quiz-a');
    expect(save?.player.totalXp).toBe(40);
    expect(screen.getByText('통과')).toBeInTheDocument();
    expect(screen.getByText('받은 경험치: 40')).toBeInTheDocument();
    expect(screen.queryByText(ALREADY_PASSED)).toBeNull();
    expect(store.getState().levelUp).toBeNull();

    const toMission = screen.getByRole('button', { name: '미션으로' });
    expect(toMission).toHaveAttribute('data-autofocus');
    expect(toMission).toHaveFocus();
    // Focus lands on the way on, so it carries the verdict as well as the score.
    expect(toMission).toHaveAccessibleDescription(/^통과 4문항 중 4개를 맞혔습니다\.\s*받은 경험치: 40$/);
    await user.click(toMission);
    expect(store.getState().screen).toEqual({ name: 'mission', nodeId: 'c01-mission-a' });
  });

  it('fails with two right, then builds a new set of other variants from the updated history', async () => {
    const { user, store } = renderQuiz();
    const { bundle } = store.context();
    const firstSet = new Map<string, number>();
    for (const right of [true, true, false, false]) {
      const { templateId, variantIndex } = shown();
      firstSet.set(templateId, variantIndex);
      await answerAll(user, bundle, [right]);
    }

    expect(screen.getByText(FAILED)).toBeInTheDocument();
    expect(screen.queryByText('통과')).toBeNull();
    const cells = within(progress('4문항 결과')).getAllByRole('listitem');
    expect(cells.map((cell) => cell.textContent)).toEqual(['1맞음', '2맞음', '3틀림', '4틀림']);
    const save = store.getState().save;
    expect(save?.progress.completedNodes).not.toContain('c01-quiz-a');
    expect(save?.player.totalXp).toBe(0);

    const retry = screen.getByRole('button', { name: RETRY });
    expect(retry).toHaveAttribute('data-autofocus');
    expect(retry).toHaveFocus();
    expect(retry).toHaveAccessibleDescription(/^통과하지 못했습니다\. 4문항 중 2개를 맞혔습니다\./);
    await user.click(retry);

    expect(progress('4문항 중 1번째')).toBeInTheDocument();
    expect(question()).toHaveFocus();
    for (let n = 0; n < 4; n++) {
      const { templateId, variantIndex } = shown();
      expect(firstSet.has(templateId)).toBe(true);
      expect(variantIndex, templateId).not.toBe(firstSet.get(templateId));
      await answerAll(user, bundle, [true]);
    }
    expect(screen.getByText('받은 경험치: 40')).toBeInTheDocument();
  });

  it('raises the level when the quiz XP crosses it', async () => {
    const { user, store } = renderQuiz(saveWith(['c01-lesson-a'], 20));
    await answerAll(user, store.context().bundle, [true, true, true, true]);
    expect(store.getState().save?.player.totalXp).toBe(60);
    expect(store.getState().levelUp).toBe(2);
  });

  it('gives no XP for a quiz already passed', async () => {
    const { user, store } = renderQuiz(saveWith(['c01-lesson-a', 'c01-quiz-a']));
    await answerAll(user, store.context().bundle, [true, true, true, true]);
    expect(screen.getByText(ALREADY_PASSED)).toBeInTheDocument();
    expect(screen.queryByText(/받은 경험치/)).toBeNull();
    expect(store.getState().save?.player.totalXp).toBe(0);
  });

  it("opens the chapter's prologue before the mission when it was never seen", async () => {
    const { user, store } = renderApp(<App />, {
      save: saveWith(['c01-lesson-a']),
      screen: QUIZ,
      bundle: makeBundleWithPrologues(),
    });
    const openNode = vi.spyOn(store, 'openNode');
    await answerAll(user, store.context().bundle, [true, true, true, true]);
    await user.click(screen.getByRole('button', { name: '미션으로' }));
    expect(openNode).toHaveBeenCalledWith('c01-mission-a');
    expect(store.getState().screen).toEqual({
      name: 'prologue',
      chapterId: 'c01',
      next: 'c01-mission-a',
      replay: false,
    });
    expect(screen.getByRole('heading', { level: 1, name: '첫 장의 서막' })).toBeInTheDocument();
  });

  it('goes back to the map when the mission after the quiz is already done', async () => {
    const { user, store } = renderQuiz(saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a']));
    await answerAll(user, store.context().bundle, [true, true, true, true]);
    expect(screen.queryByRole('button', { name: '미션으로' })).toBeNull();
    const toMap = screen.getAllByRole('button', { name: '지도로' }).find((b) => b.hasAttribute('data-autofocus'));
    expect(toMap).toHaveFocus();
    await user.click(toMap as HTMLElement);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('leaves for the map mid-quiz without recording anything', async () => {
    const { user, store } = renderQuiz();
    const apply = vi.spyOn(store, 'apply');
    await answer(user, store.context().bundle, true);
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(apply).not.toHaveBeenCalled();
    expect(store.getState().save?.progress.quizHistory).toEqual({ seen: {}, last: {} });
  });

  it('shows a locked quiz as locked, without questions', () => {
    renderQuiz(saveWith([]));
    expect(screen.getByText('잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.')).toBeInTheDocument();
    expect(document.querySelector('[data-template-id]')).toBeNull();
  });
});
