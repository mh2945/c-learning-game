import { fixedClock, newSave, type Diagnostic, type SaveData } from '@clg/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import type { Screen } from '../../state/store.ts';
import { FakeRunner, compileFailure, okResponse, runResult } from '../../test/fake-runner.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

// The c block of the fixture's c01-lesson-a, as the lesson body has it.
const HELLO = '#include <stdio.h>\nint main(void) {\n  printf("hello\\n");\n  return 0;\n}';
const LESSON: Screen = { name: 'lesson', nodeId: 'c01-lesson-a' };
const RUN = /^직접 실행해 보기/;
const C01_ALL = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node'];

const NOT_READY = '컴파일러 준비 중이라 아직 실행할 수 없습니다.';
const UNAVAILABLE = '컴파일러를 불러오지 못해 실행할 수 없습니다.';
const RUNNING = '실행 중…';
const FINISHED = '실행을 마쳤습니다.';

function saveWith(completedNodes: string[]): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes } };
}

function renderLesson(opts: { save?: SaveData; runner?: FakeRunner; screen?: Screen } = {}) {
  return renderApp(<App />, { screen: LESSON, ...opts });
}

const runButton = (): HTMLElement => screen.getByRole('button', { name: RUN });

/** Renders the lesson and waits for the compiler check, so the run button can be pressed. */
async function renderReady(opts: { save?: SaveData; runner?: FakeRunner } = {}) {
  const rendered = renderLesson(opts);
  await waitFor(() => expect(runButton()).not.toHaveAttribute('aria-disabled'));
  return rendered;
}
const results = (): HTMLElement => screen.getByRole('region', { name: '실행 결과' });
/** The result plate's one polite live region. */
function status(): HTMLElement {
  const region = results().querySelector<HTMLElement>('[aria-live="polite"]');
  if (region === null) throw new Error('the result plate has no live region');
  return region;
}

const diag = (severity: Diagnostic['severity'], message: string, hint?: string): Diagnostic => ({
  line: 3,
  column: 22,
  severity,
  message,
  ...(hint === undefined ? {} : { hint }),
});

describe('LessonScreen', () => {
  it('shows the title, the body and its example on a plate', async () => {
    const { user, store } = renderLesson();
    expect(screen.getByRole('heading', { level: 1, name: '첫 출력' })).toHaveFocus();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('printf는 따옴표 안의 글자를 화면에 그대로 내보냅니다.')).toBeInTheDocument();
    expect(document.querySelector('.plate code')?.textContent).toBe(HELLO);

    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('shows the title once when the lesson begins with it', () => {
    const { store } = renderApp(<App />, { screen: { name: 'map' } });
    // makeTestBundle() is new for every render, so this changes nothing outside the test.
    const lesson = store.context().bundle.chapters[0]?.nodes[0];
    if (lesson?.kind !== 'lesson') throw new Error('the fixture starts with a lesson');
    lesson.body = `# 첫 출력\n\n${lesson.body}\n\n## 더 알아보기`;
    act(() => store.go(LESSON));
    expect(screen.getAllByRole('heading', { name: '첫 출력' })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 3, name: '더 알아보기' })).toBeInTheDocument();
  });

  it('runs the example with its code alone and shows the output on the result plate', async () => {
    const runner = new FakeRunner();
    runner.respondWith(okResponse(['hi\n']));
    const { user } = await renderReady({ runner });
    expect(status()).toBeEmptyDOMElement();

    await user.click(runButton());
    expect(runner.calls).toHaveLength(1);
    expect(runner.calls[0]?.req).toStrictEqual({ code: HELLO });
    expect(await within(results()).findByText('hi')).toBeInTheDocument();
    expect(status()).toHaveTextContent(FINISHED);
    expect(results()).toHaveTextContent('정상 종료');
  });

  it('says when the program printed nothing, and shows what it wrote to stderr apart', async () => {
    const runner = new FakeRunner();
    runner.respondWith({
      compile: { ok: true, diagnostics: [], durationMs: 1 },
      results: [runResult({ stdout: '', stderr: 'oops\n' })],
    });
    const { user } = await renderReady({ runner });
    await user.click(runButton());
    expect(await within(results()).findByText('(출력 없음)')).toBeInTheDocument();
    const stderr = within(results()).getByRole('figure', { name: '표준 오류' });
    expect(stderr).toHaveTextContent('oops');
  });

  it('lists each diagnostic with its Korean explanation before the compiler message', async () => {
    const runner = new FakeRunner();
    const hint = '문장 끝에 세미콜론(;)이 빠졌습니다.';
    const message = "expected ';' after expression";
    runner.respondWith(compileFailure([diag('error', message, hint)]));
    const { user } = await renderReady({ runner });
    await user.click(runButton());

    const sentence = '컴파일하지 못했습니다. 오류 1개를 고친 뒤 다시 실행하십시오.';
    expect(await within(status()).findByText(sentence)).toBeInTheDocument();
    const hintEl = within(results()).getByText(hint);
    const messageEl = within(results()).getByText(message);
    expect(hintEl.compareDocumentPosition(messageEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Clang writes English: a screen reader switches to an English voice for it.
    expect(messageEl).toHaveAttribute('lang', 'en');
    expect(within(results()).getByText(/3행 22열/)).toBeInTheDocument();
  });

  it.each<[string, Diagnostic[], string]>([
    ['only errors', [diag('warning', 'w'), diag('error', 'e1'), diag('note', 'n'), diag('error', 'e2')], '오류 2개를'],
    ['no error at all, as when linking fails', [], '컴파일하지 못했습니다. 오류를 고친 뒤 다시 실행하십시오.'],
  ])('counts %s in the compile failure sentence', async (_case, diagnostics, expected) => {
    const runner = new FakeRunner();
    runner.respondWith(compileFailure(diagnostics));
    const { user } = await renderReady({ runner });
    await user.click(runButton());
    expect(await within(status()).findByText(new RegExp(expected))).toBeInTheDocument();
  });

  it('says so when the run itself fails', async () => {
    const runner = new FakeRunner();
    vi.spyOn(runner, 'run').mockRejectedValue(new Error('worker gone'));
    const { user } = await renderReady({ runner });
    await user.click(runButton());
    expect(await within(status()).findByText('실행하지 못했습니다. 다시 시도하십시오.')).toBeInTheDocument();
    expect(runButton()).not.toHaveAttribute('aria-disabled');
  });

  it('keeps the run button disabled while the compiler loads', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderLesson({ runner });
    expect(runButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(NOT_READY)).toBeInTheDocument();
    expect(runButton()).toHaveAccessibleDescription(NOT_READY);
  });

  it('keeps the run button disabled when the compiler could not load', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    renderLesson({ runner });
    expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();
    expect(runButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('announces the run through one live region that stays mounted, and allows one run at a time', async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    const { user } = await renderReady({ runner });
    const region = status();
    expect(region).toHaveAttribute('aria-live', 'polite');

    await user.click(runButton());
    expect(region).toHaveTextContent(RUNNING);
    expect(runButton()).toHaveAttribute('aria-disabled', 'true');
    // Keyboard users stay on the button they pressed.
    expect(runButton()).toHaveFocus();
    await user.click(runButton());
    expect(runner.calls).toHaveLength(1);

    await act(async () => held.resolve(okResponse(['hello\n'])));
    expect(status()).toBe(region);
    expect(region).toHaveTextContent(FINISHED);
    expect(runButton()).not.toHaveAttribute('aria-disabled');
  });

  it('drops a result that arrives after the lesson was left', async () => {
    const runner = new FakeRunner();
    const first = runner.deferNext();
    const { user, store } = await renderReady({ runner });
    await user.click(runButton());

    act(() => store.go({ name: 'map' }));
    act(() => store.go(LESSON));
    runner.respondWith(okResponse(['second\n']));
    await user.click(runButton());
    expect(await within(results()).findByText('second')).toBeInTheDocument();

    await act(async () => first.resolve(okResponse(['first\n'])));
    expect(within(results()).queryByText('first')).toBeNull();
    expect(within(results()).getByText('second')).toBeInTheDocument();
  });

  it('reports every run to the compiler, so a lost compiler disables the button again', async () => {
    const runner = new FakeRunner();
    runner.respondWith(compileFailure([{ line: 0, column: 0, severity: 'error', message: '컴파일이 10초를 넘어 멈췄습니다.' }]));
    const { user } = await renderReady({ runner });
    runner.setHealth('never');
    await user.click(runButton());
    expect(await screen.findByText(NOT_READY)).toBeInTheDocument();
    expect(runButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('finishes the lesson with completeLesson', async () => {
    const { user, store } = renderLesson();
    await user.click(screen.getByRole('button', { name: '퀴즈로 확인하기' }));
    expect(store.getState().save?.progress.completedNodes).toContain('c01-lesson-a');
    expect(store.getState().screen).toEqual({ name: 'quiz', nodeId: 'c01-quiz-a' });
  });

  it('goes back to the map from a lesson that no quiz follows', async () => {
    const { user, store } = renderLesson({
      save: saveWith(C01_ALL),
      screen: { name: 'lesson', nodeId: 'c02-lesson-a' },
    });
    expect(screen.queryByRole('button', { name: '퀴즈로 확인하기' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '완료하고 지도로' }));
    expect(store.getState().save?.progress.completedNodes).toContain('c02-lesson-a');
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('offers no quiz that is already done, and leaves a finished lesson as it was', async () => {
    const finished = saveWith(['c01-lesson-a', 'c01-quiz-a']);
    // Today's quest is set, so opening the map changes nothing either.
    const done = { ...finished, review: { ...finished.review, quest: { date: '2026-12-06', templateIds: [], answered: [] } } };
    const { user, store } = renderLesson({ save: done });
    const before = store.getState().save;
    await user.click(screen.getByRole('button', { name: '완료하고 지도로' }));
    expect(store.getState().save).toBe(before);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('shows a locked lesson as locked, without its body', () => {
    renderLesson({ screen: { name: 'lesson', nodeId: 'c02-lesson-a' } });
    expect(screen.getByText('잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.')).toBeInTheDocument();
    expect(screen.queryByText('변수는 값에 붙인 이름입니다.')).toBeNull();
    expect(screen.queryByRole('button', { name: RUN })).toBeNull();
  });
});
