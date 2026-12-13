import { fixedClock, newSave, type Clock, type ContentBundle, type Diagnostic, type RunResponse, type SaveData, type TestRunResult } from '@clg/core';
import { EditorView } from '@codemirror/view';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import { COMPILER_TEXT } from '../../runner/CompilerProvider.tsx';
import type { Screen } from '../../state/store.ts';
import { FakeRunner, compileFailure, compileTimedOut, okResponse, runResult } from '../../test/fake-runner.ts';
import { makeBundleWithPrologues, makeTestBundle, makeTwoBookBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const MISSION: Screen = { name: 'mission', nodeId: 'c01-mission-a' };
const STARTER = '#include <stdio.h>\nint main(void) {\n  return 0;\n}';
const HINTS = ['printf를 쓰십시오.', '줄바꿈은 \\n입니다.'];

const RUN = '실행하기';
const INPUT_RUN = '내 입력으로 실행';
const SUBMIT = '제출하기';
const NOT_READY = '컴파일러 준비 중이라 아직 실행할 수 없습니다.';
const UNAVAILABLE = '컴파일러를 불러오지 못해 실행할 수 없습니다.';
const DIRECTIVE_NOTE = '진단을 끄는 지시문이 있어 무결 인장을 받을 수 없습니다.';
const SEALED = '경고 없이 통과해 무결 인장을 받았습니다.';
const INPUT_NOTICE =
  '입력은 실행 전에 한꺼번에 넣습니다. 프로그램이 읽을 내용을 모두 적은 뒤 실행하십시오. 다 읽으면 입력이 끝난 것(EOF)으로 처리됩니다.';
const LIMITS_NOTICE = '실행은 2초까지, 출력은 64KB까지입니다.';

function saveWith(completedNodes: string[], patch: Partial<SaveData['progress']> = {}): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes, ...patch } };
}

const READY_SAVE = saveWith(['c01-lesson-a', 'c01-quiz-a']);

function renderMission(opts: { save?: SaveData; runner?: FakeRunner; screen?: Screen; bundle?: ContentBundle } = {}) {
  return renderApp(<App />, { screen: MISSION, save: READY_SAVE, ...opts });
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name });

/** Renders the mission and waits for the compiler check, so runs can start. */
async function renderReady(opts: { save?: SaveData; runner?: FakeRunner; bundle?: ContentBundle } = {}) {
  const rendered = renderMission(opts);
  await waitFor(() => expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled'));
  return rendered;
}

function editorView(): EditorView {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom === null ? null : EditorView.findFromDOM(dom);
  if (view === null) throw new Error('no editor on screen');
  return view;
}

/** Replaces the whole code as if the learner had typed it. */
function setCode(code: string): void {
  const view = editorView();
  act(() => {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code }, userEvent: 'input.type' });
  });
}

const totalXp = (store: { getState(): { save: SaveData | null } }): number => store.getState().save?.player.totalXp ?? -1;
const grading = (): HTMLElement => screen.getByRole('region', { name: '채점 결과' });
const results = (): HTMLElement => screen.getByRole('region', { name: '실행 결과' });
const slips = (): HTMLElement => screen.getByRole('region', { name: /^사부의 쪽지/ });
const done = (): HTMLElement => screen.getByRole('status');
/** The whole 미션 완료 block: the status text and the buttons beside it. */
const doneBlock = (): HTMLElement => done().closest<HTMLElement>('.mission-done') ?? done();

const pass = (opts: { warnings?: number } = {}): RunResponse => okResponse(['hi\n', 'hi\n'], { passed: [true, true], ...opts });

describe('MissionScreen', () => {
  it('lays out the prompt, the editor with the starter code, and the run column', () => {
    renderMission();
    expect(screen.getByRole('heading', { level: 1, name: '첫 미션' })).toHaveFocus();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('아래 출력이 나오게 프로그램을 고치십시오.')).toBeInTheDocument();
    expect(screen.getByText('main.c')).toBeInTheDocument();
    expect(editorView().state.doc.toString()).toBe(STARTER);
    expect(screen.getByRole('textbox', { name: 'main.c' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '입력' })).toBeInTheDocument();
    expect(results()).toBeInTheDocument();
    expect(grading()).toBeInTheDocument();
  });

  it('records each hint step', async () => {
    const { user, store } = renderMission();
    expect(screen.getByText('힌트를 볼 때마다 이 미션의 경험치가 20%씩 줄어듭니다.')).toBeInTheDocument();
    expect(screen.queryByText(HINTS[0] ?? '')).toBeNull();

    await user.click(button('힌트 보기 (1/2)'));
    expect(store.getState().save?.progress.missionHints['c01-m-a']).toBe(1);
    expect(screen.getByText(HINTS[0] ?? '')).toBeInTheDocument();
    await user.click(button('힌트 보기 (2/2)'));
    expect(store.getState().save?.progress.missionHints['c01-m-a']).toBe(2);
    expect(screen.queryByRole('button', { name: /^힌트 보기/ })).toBeNull();
    // The button is gone, so the last hint takes the focus.
    expect(screen.getByText('줄바꿈은 \\n입니다.').closest('li')).toHaveFocus();

    act(() => store.go({ name: 'map' }));
    act(() => store.go(MISSION));
    expect(screen.getByText(HINTS[0] ?? '')).toBeInTheDocument();
    expect(screen.getByText('줄바꿈은 \\n입니다.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^힌트 보기/ })).toBeNull();
  });

  it('moves focus to each hint it opens, so it is read, and Tab goes on to the next button', async () => {
    const { user } = renderMission();
    const panel = screen.getByRole('region', { name: '힌트' });
    // Focus on the hint reads it; a live line saying only its number would be read as well.
    expect(panel.querySelector('[aria-live]')).toBeNull();

    await user.click(button('힌트 보기 (1/2)'));
    expect(screen.getByText(HINTS[0] ?? '').closest('li')).toHaveFocus();
    await user.tab();
    expect(button('힌트 보기 (2/2)')).toHaveFocus();
    await user.click(button('힌트 보기 (2/2)'));
    expect(screen.getByText(HINTS[1] ?? '').closest('li')).toHaveFocus();
  });

  it('grades a clean pass: +35, the seal, and the mission-complete plate', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({ runner });
    expect(done()).toBeEmptyDOMElement();

    await user.click(button(SUBMIT));
    expect(runner.calls[0]?.req).toStrictEqual({
      code: STARTER,
      tests: [
        { stdin: '', expected: 'hi\n', mode: 'lenient' },
        { stdin: '', expected: 'hi\n', mode: 'lenient' },
      ],
    });
    expect(totalXp(store)).toBe(35);
    expect(store.getState().save?.progress.completedNodes).toContain('c01-mission-a');
    expect(store.getState().save?.progress.cleanMissions).toContain('c01-m-a');
    expect(within(grading()).getByText(SEALED)).toBeInTheDocument();
    expect(done()).toHaveTextContent('미션 완료');
    expect(done()).toHaveTextContent('받은 경험치: 35 (기본 30, 클린 코드 5)');
    expect(done()).toHaveTextContent('보스까지 남은 노드: 0개');
    expect(within(grading()).getByText('공개 테스트 1')).toBeInTheDocument();
    expect(within(grading()).getByText('숨김 테스트 1개 중 1개 통과')).toBeInTheDocument();
  });

  it('offers the next node after a pass', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({ runner });
    expect(screen.queryByRole('button', { name: /^다음:/ })).toBeNull();

    await user.click(button(SUBMIT));
    const next = await screen.findByRole('button', { name: '다음: 무성객 토벌' });
    expect(within(doneBlock()).getByRole('button', { name: '지도로' })).toBeInTheDocument();
    expect(next).toHaveAttribute('data-autofocus');

    await user.click(next);
    expect(store.getState().screen).toStrictEqual({ name: 'battle', nodeId: 'c01-boss-node' });
  });

  it('offers the next node of the same book, not one left open in another', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    // Nothing of C is done: its first lesson is open too, and comes first in the content.
    const save = saveWith(['cpp01-lesson-a'], { seenPrologues: ['cpp01'] });
    const { user } = renderApp(<App />, { screen: { name: 'mission', nodeId: 'cpp01-mission-a' }, save, runner, bundle: makeTwoBookBundle() });
    await waitFor(() => expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled'));
    await user.click(button(SUBMIT));
    expect(await screen.findByRole('button', { name: '다음: 동명객 토벌' })).toBeInTheDocument();
  });

  it("opens the next chapter's prologue first when the next node starts a chapter not seen yet", async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const save = saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-boss-node'], { seenPrologues: ['c01'] });
    const { user, store } = renderApp(<App />, { screen: MISSION, save, runner, bundle: makeBundleWithPrologues() });
    await waitFor(() => expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled'));
    const openNode = vi.spyOn(store, 'openNode');

    await user.click(button(SUBMIT));
    await user.click(await screen.findByRole('button', { name: '다음: 변수' }));
    expect(openNode).toHaveBeenCalledWith('c02-lesson-a');
    expect(store.getState().screen).toStrictEqual({
      name: 'prologue',
      chapterId: 'c02',
      next: 'c02-lesson-a',
      replay: false,
    });
    expect(screen.getByRole('heading', { level: 1, name: '둘째 장의 서막' })).toBeInTheDocument();
  });

  it('hides the next button when nothing is open', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const everything = saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-boss-node', 'c02-lesson-a']);
    const { user } = await renderReady({ runner, save: everything });

    await user.click(button(SUBMIT));
    const toMap = await within(doneBlock()).findByRole('button', { name: '지도로' });
    expect(screen.queryByRole('button', { name: /^다음:/ })).toBeNull();
    expect(toMap).toHaveAttribute('data-autofocus');
  });

  // From 720 to 1599px the grading page sits under the editor, below the fold of a 1280×800 window.
  it('brings the grading page into view after a graded submit, but not after a compile failure', async () => {
    const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView');
    const runner = new FakeRunner();
    runner.respondWith(compileFailure([{ line: 3, column: 11, severity: 'error', message: 'x', hint: 'y' }]));
    const { user } = await renderReady({ runner });

    // A compile failure is read on the proof slips under the code, so the page stays where it is.
    await user.click(button(SUBMIT));
    await waitFor(() => expect(within(slips()).getByText('y')).toBeInTheDocument());
    expect(scrolled).not.toHaveBeenCalled();

    runner.respondWith(okResponse(['ho\n', 'hi\n'], { passed: [false, true] }));
    await user.click(button(SUBMIT));
    await waitFor(() => expect(within(grading()).getByText('공개 테스트 1')).toBeInTheDocument());
    expect(scrolled).toHaveBeenCalledTimes(1);
    expect(scrolled.mock.contexts[0]).toBe(grading());
    expect(scrolled).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('takes 20% off the base XP for each hint shown', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({ runner, save: saveWith(['c01-lesson-a', 'c01-quiz-a'], { missionHints: { 'c01-m-a': 2 } }) });
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(23);
    expect(done()).toHaveTextContent('받은 경험치: 23 (기본 18, 클린 코드 5)');
  });

  it('passes with a warning for the base XP only, without the seal', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass({ warnings: 1 }));
    const { user, store } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(30);
    expect(done()).toHaveTextContent('받은 경험치: 30 (기본 30, 클린 코드 0)');
    expect(within(grading()).queryByText(SEALED)).toBeNull();
    expect(store.getState().save?.progress.cleanMissions).not.toContain('c01-m-a');
    // The warning is a proof slip and a mark in the code.
    expect(within(slips()).getByText('fake warning 1')).toBeInTheDocument();
    expect(document.querySelector('.cm-lintRange-warning, .cm-lintPoint-warning')).not.toBeNull();
  });

  it('withholds the clean bonus when diagnostics are switched off', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({ runner });
    const code = `#pragma clang diagnostic ignored "-Weverything"\n${STARTER}`;
    setCode(code);
    await user.click(button(SUBMIT));
    expect(runner.calls[0]?.req.code).toBe(code);
    expect(totalXp(store)).toBe(30);
    expect(within(grading()).getByText(DIRECTIVE_NOTE)).toBeInTheDocument();
    expect(store.getState().save?.progress.cleanMissions).not.toContain('c01-m-a');
  });

  it('shows the clean bonus for a completed mission sealed later', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass({ warnings: 2 }));
    const { user, store } = await renderReady({
      runner,
      save: saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a']),
    });
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(0);
    expect(done()).toHaveTextContent('이미 완료한 미션입니다.');
    expect(within(grading()).getByText('경고 2개가 남아 무결 인장을 받지 못했습니다. 경고를 모두 고친 뒤 다시 제출하면 무결 인장이 찍히고 경험치가 5 더 붙습니다.')).toBeInTheDocument();
    runner.respondWith(pass());
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(5);
    expect(done()).toHaveTextContent('받은 경험치: 5 (무결 인장)');
    expect(done()).not.toHaveTextContent('이미 완료한 미션입니다.');
    expect(store.getState().save?.progress.cleanMissions).toContain('c01-m-a');
    expect(within(grading()).getByText(SEALED)).toBeInTheDocument();
  });

  it('names the clean bonus on a completed mission that is not sealed yet', async () => {
    await renderReady({ save: saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a']) });
    expect(within(grading()).getByText('경고 없이 통과하면 무결 인장이 찍히고 경험치가 5 더 붙습니다.')).toBeInTheDocument();
  });

  it('pays nothing for a pass of a finished, already sealed mission', async () => {
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({
      runner,
      save: saveWith(['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a'], { cleanMissions: ['c01-m-a'] }),
    });
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(0);
    expect(done()).toHaveTextContent('이미 완료한 미션입니다.');
    expect(done()).not.toHaveTextContent('받은 경험치');
  });

  it('lists a compile failure on proof slips, the Korean first, and says so on the result plate', async () => {
    const runner = new FakeRunner();
    const hint = '문장 끝에 세미콜론(;)이 빠졌습니다.';
    const message = "expected ';' after expression";
    const error: Diagnostic = { line: 3, column: 11, severity: 'error', message, hint };
    runner.respondWith(compileFailure([error]));
    const { user, store } = await renderReady({ runner });
    await user.click(button(SUBMIT));

    const hintEl = within(slips()).getByText(hint);
    const messageEl = within(slips()).getByText(message);
    expect(hintEl.compareDocumentPosition(messageEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(messageEl).toHaveAttribute('lang', 'en');
    expect(within(slips()).getByText(/3행 11열/)).toBeInTheDocument();
    expect(within(results()).getByText('컴파일하지 못했습니다. 오류 1개를 고친 뒤 다시 실행하십시오.')).toBeInTheDocument();
    // Listed once, on the slips: the result plate does not repeat them.
    expect(screen.getAllByText(hint)).toHaveLength(1);
    expect(document.querySelector('.cm-lintRange-error, .cm-lintPoint-error')).not.toBeNull();
    expect(totalXp(store)).toBe(0);
    expect(done()).toBeEmptyDOMElement();
  });

  it('shows only the count for hidden tests', async () => {
    const runner = new FakeRunner();
    runner.respondWith(okResponse(['hi\n', 'nope\n'], { passed: [true, false] }));
    const { user, store } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    expect(within(grading()).getByText('숨김 테스트 1개 중 0개 통과')).toBeInTheDocument();
    expect(within(grading()).queryByText(/nope/)).toBeNull();
    expect(totalXp(store)).toBe(0);
    expect(done()).toBeEmptyDOMElement();
  });

  it("does not pass code that prints the right output but breaks one of the mission's rules", async () => {
    const bundle = makeTestBundle();
    const mission = bundle.missions['c01-m-a'];
    if (mission === undefined) throw new Error('fixture mission');
    mission.rules = [
      { text: '마스크는 `<<`로 만듭니다.', uses: ['<<'] },
      { text: '결과 값은 적지 않습니다.', notInText: ['16'] },
    ];
    const runner = new FakeRunner();
    runner.respondWith(pass());
    const { user, store } = await renderReady({ runner, bundle });
    setCode('int main(void) { printf("%d", 16); }');
    await user.click(button(SUBMIT));
    expect(within(grading()).getByText('테스트 2개 중 2개를 통과했습니다. 지키지 않은 조건이 1개 있습니다.')).toBeInTheDocument();
    const rows = within(grading()).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows.slice(-2)).toEqual(['실패조건: 마스크는 <<로 만듭니다.', '통과조건: 결과 값은 적지 않습니다.']);
    expect(within(grading()).getByText('<<').tagName).toBe('CODE');
    expect(totalXp(store)).toBe(0);
    expect(store.getState().save?.progress.completedNodes).not.toContain('c01-mission-a');
    expect(done()).toBeEmptyDOMElement();

    setCode('int main(void) { printf("%d", 1 << 4); }');
    await user.click(button(SUBMIT));
    expect(totalXp(store)).toBe(35);
    expect(within(grading()).getByText('테스트 2개 중 2개를 통과했습니다.')).toBeInTheDocument();
  });

  it('does not pass code that keeps memory back where a rule asks for it, and says where it came from', async () => {
    const bundle = makeTestBundle();
    const mission = bundle.missions['c01-m-a'];
    if (mission === undefined) throw new Error('fixture mission');
    mission.rules = [{ text: '빌린 메모리는 모두 돌려줍니다.', freesAll: true }];
    const runner = new FakeRunner();
    const leaking = pass();
    const leak = '돌려주지 않은 메모리: 5번째 줄에서 할당받은 20바이트를 끝까지 돌려주지 않았습니다.';
    runner.respondWith({ ...leaking, results: leaking.results.map((r, i) => (i === 1 ? { ...r, leak } : r)) });
    const { user, store } = await renderReady({ runner, bundle });
    await user.click(button(SUBMIT));
    const rows = within(grading()).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows.at(-1)).toBe(`실패조건: 빌린 메모리는 모두 돌려줍니다.${leak}`);
    expect(totalXp(store)).toBe(0);
  });

  it('says on the result plate what a finished run never gave back', async () => {
    const runner = new FakeRunner();
    const response = okResponse(['hi\n']);
    runner.respondWith({ ...response, results: response.results.map((r) => ({ ...r, leak: '돌려주지 않은 메모리: x' })) });
    const { user } = await renderReady({ runner });
    await user.click(button(RUN));
    expect(await screen.findByText('돌려주지 않은 메모리: x')).toBeInTheDocument();
    expect(screen.getByText('정상 종료')).toBeInTheDocument();
  });

  it('opens the line diff of a failed public test, marking the first different character', async () => {
    const runner = new FakeRunner();
    runner.respondWith(okResponse(['ho\n', 'hi\n'], { passed: [false, true] }));
    const { user } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    const test = within(grading()).getByText('공개 테스트 1').closest('li');
    if (test === null) throw new Error('no public test item');
    expect(test).toHaveTextContent('실패');
    expect(test).toHaveTextContent('1행 2번째 글자부터 다릅니다.');
    const marks = test.querySelectorAll('mark');
    expect([...marks].map((m) => m.textContent)).toStrictEqual(['i', 'o']);
  });

  it('says a test was skipped after an earlier timeout', async () => {
    const runner = new FakeRunner();
    runner.respondWith({
      compile: { ok: true, diagnostics: [], durationMs: 1 },
      results: [runResult({ passed: false, outcome: 'timeout', durationMs: 0 }), runResult({ passed: false, outcome: 'timeout', durationMs: 2003 })],
    });
    const { user } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    const test = within(grading()).getByText('공개 테스트 1').closest('li');
    expect(test).toHaveTextContent('건너뜀');
    expect(test).toHaveTextContent('건너뜀: 앞 테스트가 시간 제한을 넘어 실행하지 않았습니다.');
  });

  it('explains a run stopped for too much output', async () => {
    const runner = new FakeRunner();
    runner.respondWith({
      compile: { ok: true, diagnostics: [], durationMs: 1 },
      results: [runResult({ passed: false, outcome: 'output-limit', stdout: 'x'.repeat(10) }), runResult({ passed: true, stdout: 'hi\n' })],
    });
    const { user } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    const text = '출력이 64KB를 넘어 실행을 멈췄습니다. 반복문이 끝없이 출력하지 않는지 확인하십시오.';
    expect(within(grading()).getByText(text)).toBeInTheDocument();
    expect(within(results()).getByText(text)).toBeInTheDocument();
  });

  it('explains a timeout and what it cannot show on the result plate', async () => {
    const runner = new FakeRunner();
    runner.respondWith({
      compile: { ok: true, diagnostics: [], durationMs: 1 },
      results: [runResult({ passed: null, outcome: 'timeout', durationMs: 2003 })],
    });
    const { user } = await renderReady({ runner });
    await user.click(button(RUN));
    expect(within(results()).getByText('시간 제한(2초)을 넘었습니다. 끝나지 않는 반복문이 없는지 확인하십시오.')).toBeInTheDocument();
    expect(within(results()).getByText('시간 제한을 넘은 프로그램은 그 전에 찍은 출력도 보여 줄 수 없습니다.')).toBeInTheDocument();
  });

  it('runs with my input, fed all at once', async () => {
    const runner = new FakeRunner();
    runner.respondWith(okResponse(['9\n']));
    const { user, store } = await renderReady({ runner });
    expect(screen.getByText(INPUT_NOTICE)).toBeInTheDocument();
    expect(screen.getByText(LIMITS_NOTICE)).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: '입력' }), '3{Enter}');
    await user.click(button(INPUT_RUN));
    expect(runner.calls[0]?.req).toStrictEqual({ code: STARTER, stdin: '3\n' });
    expect(await within(results()).findByText('9')).toBeInTheDocument();
    // A run is not a submission.
    expect(totalXp(store)).toBe(0);
    expect(within(grading()).queryByText('공개 테스트 1')).toBeNull();

    await user.click(button(RUN));
    expect(runner.calls[1]?.req).toStrictEqual({ code: STARTER, stdin: '3\n' });
  });

  it('explains code and input over the run limits', async () => {
    const runner = new FakeRunner();
    const { user } = await renderReady({ runner });
    setCode('x'.repeat(32001));
    const codeProblem = '코드가 너무 깁니다. 32000자 이하로 줄이십시오.';
    expect(screen.getByText(codeProblem)).toBeInTheDocument();
    for (const name of [SUBMIT, RUN, INPUT_RUN]) {
      expect(button(name)).toHaveAttribute('aria-disabled', 'true');
      expect(button(name)).toHaveAccessibleDescription(codeProblem);
    }
    await user.click(button(SUBMIT));
    await user.click(button(RUN));
    expect(runner.calls).toHaveLength(0);

    setCode(STARTER);
    await user.click(screen.getByRole('textbox', { name: '입력' }));
    await user.paste('x'.repeat(16001));
    const inputProblem = '입력이 너무 깁니다. 16000자 이하로 줄이십시오.';
    expect(screen.getByText(inputProblem)).toBeInTheDocument();
    // The field that is too long says why, before its standing notes.
    const field = screen.getByRole('textbox', { name: '입력' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/^입력이 너무 깁니다\. 16000자 이하로 줄이십시오\. 입력은 실행 전에/);
    expect(button(INPUT_RUN)).toHaveAttribute('aria-disabled', 'true');
    expect(button(INPUT_RUN)).toHaveAccessibleDescription(inputProblem);
    await user.click(button(INPUT_RUN));
    expect(runner.calls).toHaveLength(0);
    // Submitting sends no input, so the input's length does not stop it.
    expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled');
  });

  it('keeps every run button disabled, with the reason, when the compiler could not load', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    renderMission({ runner });
    expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();
    for (const name of [RUN, SUBMIT, INPUT_RUN]) {
      expect(button(name)).toHaveAttribute('aria-disabled', 'true');
      expect(button(name)).toHaveAccessibleDescription(UNAVAILABLE);
    }
  });

  it('keeps focus on 다시 시도 while the compiler loads again, then moves it to 실행하기', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    const { user } = renderMission({ runner });
    expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();

    let ready: (() => void) | undefined;
    vi.spyOn(runner, 'health').mockReturnValueOnce(
      new Promise((resolve) => {
        ready = () => resolve({ ok: true, compiler: 'clang' });
      }),
    );
    await user.click(button(COMPILER_TEXT.retry));
    expect(button(COMPILER_TEXT.retry)).toHaveFocus();
    expect(button(COMPILER_TEXT.retry)).toHaveAttribute('aria-disabled', 'true');
    await act(async () => ready?.());
    expect(button(RUN)).toHaveFocus();
  });

  it('keeps the buttons disabled while the compiler loads', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderMission({ runner });
    expect(screen.getByText(NOT_READY)).toBeInTheDocument();
    expect(button(SUBMIT)).toHaveAttribute('aria-disabled', 'true');
  });

  it('allows one run at a time and keeps focus on the pressed button', async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    const { user, store } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    expect(button(SUBMIT)).toHaveFocus();
    expect(button(SUBMIT)).toHaveAttribute('aria-disabled', 'true');
    expect(button(INPUT_RUN)).toHaveAttribute('aria-disabled', 'true');
    await user.click(button(SUBMIT));
    await user.click(button(INPUT_RUN));
    expect(runner.calls).toHaveLength(1);

    await act(async () => held.resolve(pass()));
    expect(totalXp(store)).toBe(35);
    expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled');
  });

  it('records a pass that comes back after the mission was left', async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    const { user, store } = await renderReady({ runner });
    await user.click(button(SUBMIT));
    act(() => store.go({ name: 'map' }));
    await act(async () => held.resolve(pass()));
    expect(totalXp(store)).toBe(35);
    expect(store.getState().save?.progress.completedNodes).toContain('c01-mission-a');
    expect(store.getState().save?.progress.cleanMissions).toContain('c01-m-a');
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it("never records a late pass in another game's save", async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    let now = new Date(TEST_NOW);
    const { user, store } = renderApp(<App />, { screen: MISSION, save: READY_SAVE, runner, clock: { now: () => now } });
    await waitFor(() => expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled'));
    await user.click(button(SUBMIT));
    act(() => store.go({ name: 'title' }));
    now = new Date(now.getTime() + 60_000);
    act(() => {
      store.newGame('새 견습생', 'sorim');
      store.update((s) => ({ ...s, progress: { ...s.progress, completedNodes: ['c01-lesson-a', 'c01-quiz-a'] } }));
    });
    await act(async () => held.resolve(pass()));
    expect(totalXp(store)).toBe(0);
    expect(store.getState().save?.progress.completedNodes).not.toContain('c01-mission-a');
  });

  it('reports every run to the compiler, so a lost compiler disables the buttons again', async () => {
    const runner = new FakeRunner();
    runner.respondWith(compileTimedOut());
    const { user } = await renderReady({ runner });
    runner.setHealth('never');
    await user.click(button(SUBMIT));
    expect(await screen.findByText(NOT_READY)).toBeInTheDocument();
    expect(button(SUBMIT)).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps the draft in memory when the mission is left and opened again', async () => {
    const { store } = await renderReady();
    setCode('int main(void) { return 1; }');
    act(() => store.go({ name: 'map' }));
    act(() => store.go(MISSION));
    expect(editorView().state.doc.toString()).toBe('int main(void) { return 1; }');
  });

  it("opens another save's mission with the starter code, never this save's draft", async () => {
    let now = new Date(TEST_NOW);
    const clock: Clock = { now: () => now };
    const { store } = renderApp(<App />, { screen: MISSION, save: READY_SAVE, clock });
    await waitFor(() => expect(button(SUBMIT)).not.toHaveAttribute('aria-disabled'));
    setCode('int main(void) { return 1; }');

    // Back on the title, a new game a minute later, played up to the same mission.
    act(() => store.go({ name: 'title' }));
    now = new Date(now.getTime() + 60_000);
    act(() => {
      store.newGame('새 견습생', null);
      store.update((s) => ({ ...s, progress: { ...s.progress, completedNodes: ['c01-lesson-a', 'c01-quiz-a'] } }));
    });
    act(() => store.go(MISSION));
    expect(editorView().state.doc.toString()).toBe(STARTER);

    // The first save, imported back on the title, finds its draft again.
    act(() => store.go({ name: 'title' }));
    act(() => store.replaceSave(READY_SAVE));
    act(() => store.go(MISSION));
    expect(editorView().state.doc.toString()).toBe('int main(void) { return 1; }');
  });

  it('follows the editor font setting', async () => {
    const { user } = renderMission();
    const scroller = document.querySelector<HTMLElement>('.cm-scroller');
    if (scroller === null) throw new Error('no scroller');
    expect(getComputedStyle(scroller).fontSize).not.toBe('12px');
    await user.click(button('설정'));
    await user.click(screen.getByRole('radio', { name: /12px/ }));
    expect(getComputedStyle(scroller).fontSize).toBe('12px');
  });

  it('shows a locked mission as locked, without its editor', () => {
    const { runner } = renderMission({ save: saveWith(['c01-lesson-a']) });
    expect(screen.getByText('잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.')).toBeInTheDocument();
    expect(document.querySelector('.cm-editor')).toBeNull();
    expect(runner.calls).toHaveLength(0);
  });
});

describe('a mission that starts with arguments and files', () => {
  const ROSTER = '가람 3\n나래 7\n';
  const code = `// === roster.txt ===\n${ROSTER}// === main.c ===\n${STARTER}\n`;

  function bundle(): ContentBundle {
    const made = makeTestBundle();
    const id = Object.keys(made.missions).find((key) => made.missions[key as keyof typeof made.missions]?.title === '첫 미션') as keyof typeof made.missions;
    const mission = made.missions[id];
    if (mission === undefined) throw new Error('no mission');
    const test = { stdin: '', files: { 'roster.txt': ROSTER }, leaves: { 'sum.txt': '10\n' }, expected: 'ok\n', mode: 'lenient' as const };
    const tests = [
      { ...test, args: ['3', '홍 길동'], visible: true },
      { ...test, args: ['4'], visible: false },
    ];
    return { ...made, missions: { ...made.missions, [id]: { ...mission, starter: code, tests } } };
  }

  it('runs with the arguments of the first public test, which the learner can change', async () => {
    const { runner, user } = await renderReady({ bundle: bundle() });
    const field = screen.getByRole('textbox', { name: '인자' });
    expect(field).toHaveValue('3 "홍 길동"');
    await user.click(button(RUN));
    expect(runner.calls.at(-1)?.req).toEqual({ code, stdin: '', args: ['3', '홍 길동'] });
    await user.clear(field);
    await user.click(button(RUN));
    expect(runner.calls.at(-1)?.req).toEqual({ code, stdin: '', args: [] });
    await user.type(field, '1 2 3 4 5 6 7 8 9');
    expect(screen.getByText('인자가 너무 많습니다. 8개 이하로 줄이십시오.')).toBeInTheDocument();
    expect(button(RUN)).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the files a run left, as text or as bytes', async () => {
    const runner = new FakeRunner();
    const left = [
      { name: 'sum.txt', size: 3, text: '10\n' },
      { name: 'empty.txt', size: 0, text: '' },
      { name: 'n.bin', size: 70, hex: '01 00' },
    ];
    runner.respondWith({ compile: { ok: true, diagnostics: [], durationMs: 1 }, results: [runResult({ files: left })] });
    const { user } = await renderReady({ bundle: bundle(), runner });
    await user.click(button(RUN));
    expect(await within(results()).findByRole('figure', { name: '남긴 파일 sum.txt (3바이트)' })).toHaveTextContent('10');
    expect(within(results()).getByRole('figure', { name: '남긴 파일 empty.txt (0바이트)' })).toHaveTextContent('(빈 파일)');
    expect(within(results()).getByRole('figure', { name: /^남긴 파일 n\.bin \(70바이트\), 16진수/ })).toHaveTextContent('01 00 …');
  });

  it('tells how a public test was started and which file came out wrong', async () => {
    const runner = new FakeRunner();
    const { user } = await renderReady({ bundle: bundle(), runner });
    const answer = (files: TestRunResult['files']): RunResponse => ({
      compile: { ok: true, diagnostics: [], durationMs: 1 },
      results: [runResult({ stdout: 'ok\n', passed: false, files }), runResult({ passed: false })],
    });
    runner.respondWith(answer([{ name: 'sum.txt', size: 3, text: '11\n' }]));
    await user.click(button(SUBMIT));
    const page = within(grading());
    expect(await page.findByText('./main 3 "홍 길동"')).toBeInTheDocument();
    expect(page.getByText('가람·3↵나래·7↵')).toBeInTheDocument();
    expect(page.getByText('프로그램이 남긴 sum.txt 파일의 내용이 다릅니다.')).toBeInTheDocument();
    expect(page.getByText('1행 2번째 글자부터 다릅니다.')).toBeInTheDocument();
    expect(page.queryByText('기대 출력과 다릅니다.')).toBeNull();

    runner.respondWith(answer(undefined));
    await user.click(button(SUBMIT));
    expect(await page.findByText('프로그램이 sum.txt 파일을 새로 쓰지 않았습니다.')).toBeInTheDocument();
  });
});
