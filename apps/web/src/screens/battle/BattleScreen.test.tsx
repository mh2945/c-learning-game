import { fixedClock, newSave, type ContentBundle, type SaveData } from '@clg/core';
import { EditorView } from '@codemirror/view';
import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import { COMPILER_TEXT } from '../../runner/CompilerProvider.tsx';
import { STAGE_LAYOUT } from '../../battle/choreography.ts';
import type { Fighter } from '../../battle/fighters.ts';
import type { Screen } from '../../state/store.ts';
import { FakeRunner, okResponse } from '../../test/fake-runner.ts';
import { makeBundleWithEnding, makeTestBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';
import * as seed from '../../util/seed.ts';

// jsdom has no 2D context, so nothing is drawn unless a test gives it one (`watchBodies`); then each fighter's
// drawing is recorded here instead of painted.
const drawFighter = vi.hoisted(() => vi.fn<(frame: unknown, fighter: Fighter, now: number) => void>());
vi.mock('../../battle/fighters.ts', () => ({ drawFighter }));

const BATTLE: Screen = { name: 'battle', nodeId: 'c01-boss-node' };
const BEFORE_BOSS = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a'];
/** With this seed neither of the first two right answers is critical (core rng: 0.734, then 0.325). */
const PLAIN_SEED = 2;
/** With this seed the first right answer is critical (0.012 < 0.15). */
const CRIT_SEED = 7;

const ATTACK = '기본 공격';
const FINISHER = '필살기';
const CAST = '시전하기';
const CANCEL = '시전 취소';
const TO_BATTLE = '전투로';
const NO_COMPILER = '컴파일러가 없어 기본 공격만 할 수 있습니다.';
const HELD = '출력은 맞지만 지키지 않은 조건이 있어 시전하지 않았습니다. 채점 결과를 보고 고친 뒤 다시 시전하십시오.';

/** A save that has finished everything before the chapter boss, with reduced motion on. */
function readySave(opts: { totalXp?: number; completed?: string[]; motion?: boolean } = {}): SaveData {
  const save = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return {
    ...save,
    player: { ...save.player, totalXp: opts.totalXp ?? 0 },
    progress: { ...save.progress, completedNodes: opts.completed ?? BEFORE_BOSS },
    settings: { ...save.settings, reducedMotion: opts.motion === true ? 'off' : 'on' },
  };
}

function renderBattle(opts: { save?: SaveData; runner?: FakeRunner; bundle?: ContentBundle; seed?: number } = {}) {
  vi.spyOn(seed, 'newSeed').mockReturnValue(opts.seed ?? PLAIN_SEED);
  const rendered = renderApp(<App />, {
    screen: BATTLE,
    save: opts.save ?? readySave(),
    ...(opts.runner === undefined ? {} : { runner: opts.runner }),
    ...(opts.bundle === undefined ? {} : { bundle: opts.bundle }),
  });
  return { ...rendered, bundle: opts.bundle ?? makeTestBundle() };
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const meter = (name: string): HTMLElement => screen.getByRole('meter', { name });
const log = (): HTMLElement => screen.getByRole('list', { name: '전투 기록' });
const save = (store: { getState(): { save: SaveData | null } }): SaveData => {
  const current = store.getState().save;
  if (current === null) throw new Error('no save');
  return current;
};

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

/** One basic attack: attack, answer, back to the battle. */
async function attack(user: UserEvent, bundle: ContentBundle, right: boolean): Promise<void> {
  await user.click(button(ATTACK));
  await answer(user, bundle, right);
  await user.click(button(TO_BATTLE));
}

/** Lets the stage draw, and reads what each fighter is shown doing. */
function watchBodies() {
  drawFighter.mockClear();
  const ctx = {
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {},
    clearRect: () => {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const shown = (spot: number) =>
    drawFighter.mock.calls.filter(([, f]) => f.spot === spot).map(([, f]) => ({ act: f.doing.act, stance: f.doing.stance, flash: f.flash }));
  return {
    hero: () => shown(STAGE_LAYOUT.heroX),
    boss: () => shown(STAGE_LAYOUT.bossX),
    forget: () => drawFighter.mockClear(),
  };
}
const PLAIN = { act: null, stance: 'idle', flash: false };

async function compilerReady(): Promise<void> {
  await waitFor(() => expect(screen.queryByText(NO_COMPILER)).not.toBeInTheDocument());
}

/**
 * With motion on (every blow locks the actions for its effects): two right answers, then the finisher
 * with a passing cast in hand. The cast is left to the test, under fake timeouts.
 */
async function readyToWinWithMotion(runner: FakeRunner) {
  const rendered = renderBattle({ runner, save: readySave({ totalXp: 100, motion: true }) });
  const { user, bundle } = rendered;
  await compilerReady();
  for (let i = 0; i < 2; i++) {
    await waitFor(() => expect(button(ATTACK)).not.toHaveAttribute('aria-disabled'));
    await attack(user, bundle, true);
  }
  await waitFor(() => expect(button(FINISHER)).not.toHaveAttribute('aria-disabled'));
  await user.click(button(FINISHER));
  runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
  return rendered;
}

/** Casts with fake timeouts (the effects' lock is one), letting the run's promises settle on a real one. */
async function castUnderFakeTimeouts(): Promise<void> {
  const realTimeout = globalThis.setTimeout;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  await act(async () => {
    button(CAST).click();
    await new Promise((resolve) => realTimeout(resolve, 0));
  });
}

/** For tests that wait out real effects (about three seconds), which a busy machine can double. */
const WITH_MOTION = { timeout: 20_000 };

describe('BattleScreen', () => {
  it('keeps the hp a fight started with', () => {
    const { store } = renderBattle({ save: readySave({ totalXp: 191 }) });
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuemax', '120');
    expect(screen.getByText(/체력 120 \/ 120/)).toBeInTheDocument();
    act(() => {
      store.apply((s) => ({
        save: { ...s, player: { ...s.player, totalXp: s.player.totalXp + 500 } },
        reward: { xp: 500, levelsGained: [], completed: [], titles: [], cosmetics: [] },
      }));
    });
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuemax', '120');
    expect(screen.getByText(/체력 120 \/ 120/)).toBeInTheDocument();
  });

  it('builds the battle from battleConfigFor(boss)', () => {
    renderBattle();
    expect(screen.getByRole('heading', { level: 1, name: '무성객 토벌' })).toHaveFocus();
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuemax', '60');
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '60');
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuemax', '100');
    expect(meter('집중력')).toHaveAttribute('aria-valuemax', '3');
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('져도 진행도는 그대로 남습니다.')).toBeInTheDocument();
    expect(log()).toHaveAttribute('aria-live', 'polite');
  });

  it('judges a basic attack the moment it is answered and records only the practice', async () => {
    const { user, store, bundle } = renderBattle();
    await user.click(button(ATTACK));
    const shown = question().dataset.templateId ?? '';
    expect(bundle.bosses['c01-boss']?.templateIds).toContain(shown);

    await answer(user, bundle, true);
    // Judged before "전투로": the boss has already lost 10.
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '50');
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '1');
    expect(within(log()).getByText(/^정답입니다\./)).toBeInTheDocument();
    expect(within(log()).getByText('정답입니다. 무성객에게 10의 피해를 주었습니다.')).toBeInTheDocument();
    // The verdict shows in the question, but only the log speaks: one live record of the fight.
    const verdict = screen.getByText('정답입니다.');
    expect(verdict).toBeInTheDocument();
    expect(verdict.closest('[aria-live]')).toBeNull();
    const after = save(store);
    expect(after.progress.quizHistory.seen[shown]).toHaveLength(1);
    expect(after.player.totalXp).toBe(0);
    expect(after.review.cards).toEqual({});

    await user.click(button(TO_BATTLE));
    expect(button(ATTACK)).toHaveFocus();
  });

  it('deals double damage on a critical hit', async () => {
    const { user, bundle } = renderBattle({ seed: CRIT_SEED });
    await user.click(button(ATTACK));
    await answer(user, bundle, true);
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');
    expect(within(log()).getByText('치명타입니다. 무성객에게 20의 피해를 주었습니다.')).toBeInTheDocument();
    // The Korean word goes over the canvas in the DOM, hidden from screen readers (the log says it).
    const words = document.querySelector('.battle-fx');
    expect(words).toHaveAttribute('aria-hidden', 'true');
    expect(words).toHaveTextContent('치명타!');
  });

  it('keeps the actions inert while the blow plays when motion is not reduced, then frees them', async () => {
    const { user, bundle } = renderBattle({ save: readySave({ motion: true }) });
    await user.click(button(ATTACK));
    await answer(user, bundle, true);
    await user.click(button(TO_BATTLE));
    // The hit locks for 900 ms: the attack stays focusable but inert, and says why.
    expect(button(ATTACK)).toHaveAttribute('aria-disabled', 'true');
    expect(button(ATTACK)).toHaveAccessibleDescription(expect.stringContaining('효과가 끝나면 고를 수 있습니다.'));
    await user.click(button(ATTACK));
    expect(document.querySelector('[data-template-id]')).toBeNull();
    await waitFor(() => expect(button(ATTACK)).not.toHaveAttribute('aria-disabled'));
    expect(screen.queryByText('효과가 끝나면 고를 수 있습니다.')).not.toBeInTheDocument();
  });

  it('takes the life off the gauge when the blow lands, not when the answer is given', async () => {
    const { user, bundle } = renderBattle({ save: readySave({ motion: true }) });
    const hp = (name: string): number => Number(meter(name).getAttribute('aria-valuenow'));
    const bossName = `${bundle.bosses['c01-boss']?.name} 체력`;
    const full = hp(bossName);
    await user.click(button(ATTACK));
    await answer(user, bundle, true);
    expect(hp(bossName)).toBe(full);
    await waitFor(() => expect(hp(bossName)).toBeLessThan(full));
    await user.click(button(TO_BATTLE));
    await waitFor(() => expect(button(ATTACK)).not.toHaveAttribute('aria-disabled'));

    // A wrong answer: the hero is blocked first, and only then is the boss on him.
    await user.click(button(ATTACK));
    await answer(user, bundle, false);
    expect(hp(`${TEST_PLAYER} 체력`)).toBe(100);
    await waitFor(() => expect(hp(`${TEST_PLAYER} 체력`)).toBe(50), { timeout: 3000 });
  });

  it('moves both bodies through a blow: on guard, the strike, the boss struck and flashing', async () => {
    const bodies = watchBodies();
    const { user, bundle } = renderBattle({ save: readySave({ motion: true }) });
    await waitFor(() => expect([bodies.hero().at(-1), bodies.boss().at(-1)]).toEqual([PLAIN, PLAIN]));
    await user.click(button(ATTACK));
    await waitFor(() => expect(bodies.hero().at(-1)).toMatchObject({ stance: 'ready' }));
    await answer(user, bundle, true);
    expect(document.querySelectorAll('[data-state="losing"]'), 'no cell goes out before the blow').toHaveLength(0);
    await waitFor(() => expect(bodies.hero().at(-1)).toMatchObject({ act: 'attack' }));
    await waitFor(() => expect(bodies.boss().at(-1)).toMatchObject({ act: 'hurt', flash: true }));
    await waitFor(() => expect(document.querySelectorAll('[data-state="losing"]').length).toBeGreaterThan(0));
    await waitFor(() => expect(bodies.boss().at(-1)).toMatchObject({ flash: false }));
  });

  it('holds the weapon up while casting, goes down in defeat, and stands again for the next fight', async () => {
    const bodies = watchBodies();
    const { user, bundle } = renderBattle({ runner: new FakeRunner() });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    await waitFor(() => expect(bodies.hero().at(-1)).toMatchObject({ stance: 'cast' }));
    await user.click(button(CANCEL));
    await waitFor(() => expect(bodies.hero().at(-1)).toMatchObject({ stance: 'idle' }));
    await attack(user, bundle, false);
    expect(bodies.boss().some((b) => b.act === 'claw')).toBe(true);
    await attack(user, bundle, false);
    await waitFor(() => expect(bodies.hero().at(-1)).toMatchObject({ act: 'kneel' }));
    await user.click(button('다시 도전'));
    bodies.forget();
    await waitFor(() => expect([bodies.hero().at(-1), bodies.boss().at(-1)]).toEqual([PLAIN, PLAIN]));
  });

  it('keeps the defeat notice when reduced motion is turned off under it', async () => {
    const { user, store, bundle } = renderBattle();
    await attack(user, bundle, false);
    await attack(user, bundle, false);
    expect(screen.getByRole('region', { name: '전투에서 졌습니다.' })).toBeInTheDocument();
    act(() => void store.update((s) => ({ ...s, settings: { ...s.settings, reducedMotion: 'off' } })));
    expect(screen.getByRole('region', { name: '전투에서 졌습니다.' })).toBeInTheDocument();
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuenow', '0');
  });

  it('lets the boss strike back after a wrong answer, without a review card', async () => {
    const { user, store, bundle } = renderBattle();
    await user.click(button(ATTACK));
    await answer(user, bundle, false);
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuenow', '50');
    expect(within(log()).getByText('오답입니다. 공격이 막혔습니다.')).toBeInTheDocument();
    expect(within(log()).getByText(/반격/)).toHaveTextContent('무성객의 반격으로 50의 피해를 입었습니다.');
    expect(screen.getByText('오답입니다.')).toBeInTheDocument();
    // The battle does not schedule reviews, so the question view must not say it did.
    expect(screen.queryByText(/복습에 넣었습니다/)).not.toBeInTheDocument();
    expect(save(store).review.cards).toEqual({});
  });

  it('keeps the finisher focusable but inert while focus is short, and says how much more is needed', async () => {
    renderBattle();
    await compilerReady();
    const finisher = button(FINISHER);
    expect(finisher).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('집중력 2만큼 더 필요합니다.')).toBeInTheDocument();
    expect(finisher).toHaveAccessibleDescription(expect.stringContaining('집중력 2만큼 더 필요합니다.'));
    expect(button(ATTACK)).not.toHaveAttribute('aria-disabled');
  });

  it('casts the finisher after two right answers, wins, and pays the boss reward once', async () => {
    const runner = new FakeRunner();
    const { user, store, bundle } = renderBattle({ runner, save: readySave({ totalXp: 100 }) });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '2');
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');

    await user.click(button(FINISHER));
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('아래 출력이 나오게 프로그램을 고치십시오.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'main.c' })).toBeInTheDocument();
    expect(screen.getByText('시전 취소를 누르면 쓴 집중력을 돌려받습니다.')).toBeInTheDocument();
    expect(within(log()).getByText('필살기를 준비합니다. 코드를 작성하십시오.')).toBeInTheDocument();

    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    expect(runner.calls).toHaveLength(1);
    expect(runner.calls[0]?.req.tests).toEqual([{ stdin: '', expected: 'boss\n', mode: 'lenient' }]);

    const dialog = await screen.findByRole('dialog', { name: '레벨이 올랐습니다. 이제 레벨 3입니다.' });
    expect(within(log()).getByText('필살기가 적중했습니다. 40의 피해를 주었습니다.')).toBeInTheDocument();
    expect(within(log()).getByText('전투에서 이겼습니다.')).toBeInTheDocument();
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '0');
    const banner = screen.getByRole('region', { name: '전투에서 이겼습니다.' });
    expect(within(banner).getByText('받은 경험치: 100')).toBeInTheDocument();
    expect(within(banner).getByText('칭호: 무성객 격파자')).toBeInTheDocument();
    expect(within(banner).getByText('외형: 붉은 피풍의')).toBeInTheDocument();

    const after = save(store);
    expect(after.progress.completedNodes).toContain('c01-boss-node');
    expect(after.player.titles).toEqual(['무성객 격파자']);
    expect(after.player.cosmetics).toEqual(['cape-red']);
    expect(after.player.totalXp).toBe(200);

    await user.click(within(dialog).getByRole('button', { name: '계속하기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: '지도로' })).toHaveFocus();
    await user.click(within(banner).getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('leads from the win to the ending when the chapter has one', async () => {
    const runner = new FakeRunner();
    const { user, store, bundle } = renderBattle({ runner, bundle: makeBundleWithEnding() });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    await user.click(await screen.findByRole('button', { name: '계속하기' }));
    const banner = screen.getByRole('region', { name: '전투에서 이겼습니다.' });
    expect(within(banner).getByRole('button', { name: '맺음말 읽기' })).toHaveFocus();
    expect(within(banner).getByRole('button', { name: '지도로' })).toBeInTheDocument();
    await user.click(within(banner).getByRole('button', { name: '맺음말 읽기' }));
    expect(store.getState().screen).toEqual({ name: 'epilogue', chapterId: 'c01' });
  });

  it('saves the win at once but holds the level-up dialog until the boss has fallen, when motion is on', WITH_MOTION, async () => {
    const runner = new FakeRunner();
    const { user, store } = await readyToWinWithMotion(runner);
    try {
      await castUnderFakeTimeouts();
      // The win is in the save from the victory event on...
      expect(within(log()).getByText('전투에서 이겼습니다.')).toBeInTheDocument();
      expect(save(store).progress.completedNodes).toContain('c01-boss-node');
      expect(save(store).player.totalXp).toBe(200);
      // ...but the finisher (1400 ms) and the boss's fall (1700 ms) play first, with no dialog over them.
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(3000));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: '전투에서 이겼습니다.' })).not.toBeInTheDocument();
      // The lock ends: the banner and the dialog come together.
      await act(() => vi.advanceTimersByTimeAsync(100));
      expect(screen.getByRole('region', { name: '전투에서 이겼습니다.' })).toBeInTheDocument();
      const dialog = screen.getByRole('dialog', { name: '레벨이 올랐습니다. 이제 레벨 3입니다.' });
      expect(within(dialog).getByRole('button', { name: '계속하기' })).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
    await user.click(screen.getByRole('button', { name: '계속하기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: '전투에서 이겼습니다.' })).getByRole('button', { name: '지도로' }),
    ).toHaveFocus();
  });

  it('shows a held level-up on the map when the learner leaves during the victory effects', WITH_MOTION, async () => {
    const runner = new FakeRunner();
    const { store } = await readyToWinWithMotion(runner);
    try {
      await castUnderFakeTimeouts();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      // The top bar already reads "지도로" while the victory effects play.
      act(() => button('지도로').click());
      expect(store.getState().screen).toEqual({ name: 'map' });
      expect(screen.getByRole('dialog', { name: '레벨이 올랐습니다. 이제 레벨 3입니다.' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('focuses "지도로" as soon as the victory shows when there is no level-up', async () => {
    const runner = new FakeRunner();
    // Level 2 with nothing toward level 3 (141 needed): the boss's 100 does not raise it.
    const { user, bundle } = renderBattle({ runner, save: readySave({ totalXp: 50 }) });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    const banner = await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: '지도로' })).toHaveFocus();
  });

  it('offers the way back to the map once the boss is beaten', async () => {
    const runner = new FakeRunner();
    const { user, bundle } = renderBattle({ runner, save: readySave({ totalXp: 50 }) });
    await compilerReady();
    expect(button('물러나기')).toBeInTheDocument();
    expect(screen.getByText('져도 진행도는 그대로 남습니다.')).toBeInTheDocument();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    const banner = await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    const back = screen.getAllByRole('button', { name: '지도로' });
    expect(back.length).toBeGreaterThan(1);
    expect(back.some((b) => !banner.contains(b))).toBe(true);
    expect(screen.queryByRole('button', { name: '물러나기' })).not.toBeInTheDocument();
    expect(screen.queryByText('져도 진행도는 그대로 남습니다.')).not.toBeInTheDocument();
  });

  it('says a boss beaten before gives nothing more', async () => {
    const runner = new FakeRunner();
    const { user, store, bundle } = renderBattle({ runner, save: readySave({ completed: [...BEFORE_BOSS, 'c01-boss-node'] }) });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    const banner = await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    expect(within(banner).getByText('이미 물리친 보스라 보상은 없습니다.')).toBeInTheDocument();
    expect(within(banner).queryByText(/받은 경험치/)).not.toBeInTheDocument();
    expect(save(store).player.totalXp).toBe(0);
  });

  it('shows the failed tests and lets the boss strike back when the finisher misses', async () => {
    const runner = new FakeRunner();
    const { user, bundle } = renderBattle({ runner });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['nope\n'], { passed: [false] }));
    await user.click(button(CAST));
    expect(await within(log()).findByText('필살기가 불발되었습니다. 테스트 0/1개 통과.')).toBeInTheDocument();
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuenow', '50');
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');
    const grading = screen.getByRole('region', { name: '채점 결과' });
    expect(within(grading).getByText('테스트 1개 중 0개를 통과했습니다.')).toBeInTheDocument();
    expect(within(grading).getByText('실패')).toBeInTheDocument();
  });

  it('holds a cast that prints the right output but breaks a rule: nothing lost, and the reason shown', async () => {
    const bundle = makeTestBundle();
    const mission = bundle.missions['c01-m-boss'];
    if (mission === undefined) throw new Error('fixture mission');
    mission.rules = [{ text: '마스크는 `<<`로 만듭니다.', uses: ['<<'] }];
    const runner = new FakeRunner();
    const { user } = renderBattle({ runner, bundle });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    const grading = await screen.findByRole('region', { name: '채점 결과' });
    expect(within(grading).getByText('테스트 1개 중 1개를 통과했습니다. 지키지 않은 조건이 1개 있습니다.')).toBeInTheDocument();
    expect(screen.getByText(HELD)).toBeInTheDocument();
    // Still casting: no miss, no blow on either side, and the code can be mended.
    expect(within(log()).queryByText(/불발|적중/)).not.toBeInTheDocument();
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuenow', '100');
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');
    expect(button(CAST)).not.toHaveAttribute('aria-disabled');

    // Cancelled and opened again, the last cast is forgotten.
    await user.click(button(CANCEL));
    expect(screen.queryByRole('region', { name: '채점 결과' })).not.toBeInTheDocument();
    await user.click(button(FINISHER));
    expect(screen.queryByText(HELD)).not.toBeInTheDocument();

    const dom = document.querySelector<HTMLElement>('.cm-editor');
    const view = dom === null ? null : EditorView.findFromDOM(dom);
    if (view === null) throw new Error('no editor');
    act(() => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: 'int main(void) { 1 << 4; }' } }));
    await user.click(button(CAST));
    expect(await within(log()).findByText('필살기가 적중했습니다. 40의 피해를 주었습니다.')).toBeInTheDocument();
  });

  it('shows the compiling status while the cast runs', async () => {
    const runner = new FakeRunner();
    const { user, bundle } = renderBattle({ runner });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    const held = runner.deferNext();
    await user.click(button(CAST));
    expect(screen.getByRole('status')).toHaveTextContent('운기 중: 코드를 컴파일하고 있습니다');
    expect(button(CAST)).toHaveAttribute('aria-disabled', 'true');
    await act(async () => {
      held.resolve(okResponse(['boss\n'], { passed: [true] }));
      await Promise.resolve();
    });
    await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says so when a cast could not run, and lets it be cast again', async () => {
    const runner = new FakeRunner();
    const { user, bundle } = renderBattle({ runner });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    vi.spyOn(runner, 'run').mockRejectedValueOnce(new Error('worker gone'));
    await user.click(button(CAST));

    const error = await screen.findByText('실행하지 못했습니다. 다시 시도하십시오.');
    // Announced from a live line that was there before the error.
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(button(CAST)).not.toHaveAttribute('aria-disabled');
    expect(button(CAST)).toHaveFocus();
    // The cast neither hit nor missed: still casting, nothing logged, the boss untouched.
    expect(screen.getByRole('textbox', { name: 'main.c' })).toBeInTheDocument();
    expect(within(log()).queryByText(/불발/)).not.toBeInTheDocument();
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');

    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    expect(screen.queryByText('실행하지 못했습니다. 다시 시도하십시오.')).not.toBeInTheDocument();
  });

  it('widens the step page for the finisher while it is cast, and only then (T11-r3)', async () => {
    const { user, bundle } = renderBattle();
    await compilerReady();
    const layout = document.querySelector('.battle');
    expect(layout).toHaveAttribute('data-phase', 'choose');
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    expect(layout).toHaveAttribute('data-phase', 'casting');
    await user.click(button(CANCEL));
    expect(layout).toHaveAttribute('data-phase', 'choose');
  });

  it('gives the focus back when the cast is cancelled, and forgets a run in flight', async () => {
    const runner = new FakeRunner();
    const { user, bundle } = renderBattle({ runner });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '0');
    const held = runner.deferNext();
    await user.click(button(CAST));
    await user.click(button(CANCEL));
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '2');
    expect(within(log()).getByText('필살기를 취소했습니다. 집중력을 돌려받았습니다.')).toBeInTheDocument();
    expect(button(ATTACK)).toBeInTheDocument();

    // The forgotten run's answer arrives late: nothing changes.
    await act(async () => {
      held.resolve(okResponse(['boss\n'], { passed: [true] }));
      await Promise.resolve();
    });
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '40');
    expect(screen.queryByRole('region', { name: '전투에서 이겼습니다.' })).not.toBeInTheDocument();
  });

  it('ends in defeat after two wrong answers, names the weakest concepts, and starts over', async () => {
    const { user, store, bundle } = renderBattle();
    await attack(user, bundle, false);
    await user.click(button(ATTACK));
    await answer(user, bundle, false);
    expect(within(log()).getByText('전투에서 졌습니다. 진행도는 그대로 남습니다.')).toBeInTheDocument();
    await user.click(button(TO_BATTLE));

    const notice = screen.getByRole('region', { name: '전투에서 졌습니다.' });
    expect(within(notice).getByText('printf 출력')).toBeInTheDocument();
    expect(within(notice).getByText('주석')).toBeInTheDocument();
    expect(within(notice).getAllByRole('listitem')).toHaveLength(2);
    expect(within(notice).getByRole('button', { name: '복습하기' })).toBeInTheDocument();

    await user.click(within(notice).getByRole('button', { name: '다시 도전' }));
    expect(meter(`${TEST_PLAYER} 체력`)).toHaveAttribute('aria-valuenow', '100');
    expect(meter('무성객 체력')).toHaveAttribute('aria-valuenow', '60');
    expect(meter('집중력')).toHaveAttribute('aria-valuenow', '0');
    expect(button(ATTACK)).not.toHaveAttribute('aria-disabled');
    expect(save(store).progress.completedNodes).not.toContain('c01-boss-node');
  });

  it('goes to the review from the defeat notice', async () => {
    const { user, store, bundle } = renderBattle();
    await attack(user, bundle, false);
    await attack(user, bundle, false);
    await user.click(screen.getByRole('button', { name: '복습하기' }));
    expect(store.getState().screen).toEqual({ name: 'review' });
  });

  it('fights with basic attacks only when the compiler failed to load', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    const { user } = renderBattle({ runner });
    await waitFor(() => expect(screen.getByText(NO_COMPILER)).toBeInTheDocument());
    expect(button(FINISHER)).toHaveAttribute('aria-disabled', 'true');
    expect(button(FINISHER)).toHaveAccessibleDescription(expect.stringContaining(NO_COMPILER));
    await user.click(button(FINISHER));
    expect(screen.queryByRole('textbox', { name: 'main.c' })).not.toBeInTheDocument();
    await user.click(button(ATTACK));
    expect(question()).toBeInTheDocument();
  });

  it('keeps focus on 다시 시도 while the compiler loads again', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    const { user } = renderBattle({ runner });
    await waitFor(() => expect(screen.getByText(NO_COMPILER)).toBeInTheDocument());

    runner.setHealth('never');
    await user.click(button(COMPILER_TEXT.retry));
    expect(button(COMPILER_TEXT.retry)).toHaveFocus();
    expect(button(COMPILER_TEXT.retry)).toHaveAccessibleDescription(COMPILER_TEXT.loading);
  });

  it('keeps the finisher code when the fight is left and fought again', async () => {
    const { user, store, bundle } = renderBattle({ save: readySave({ totalXp: 100 }) });
    const toFinisher = async (): Promise<EditorView> => {
      await compilerReady();
      await attack(user, bundle, true);
      await attack(user, bundle, true);
      await user.click(button(FINISHER));
      const view = EditorView.findFromDOM(screen.getByRole('textbox', { name: 'main.c' }));
      if (view === null) throw new Error('no finisher editor');
      return view;
    };
    const first = await toFinisher();
    act(() => {
      first.dispatch({ changes: { from: 0, to: first.state.doc.length, insert: 'int main(void) { return 2; }' } });
    });

    act(() => store.go({ name: 'map' }));
    act(() => store.go(BATTLE));
    const again = await toFinisher();
    expect(again.state.doc.toString()).toBe('int main(void) { return 2; }');
  });

  it('shows the locked notice for a boss that is not open yet', () => {
    renderBattle({ save: readySave({ completed: ['c01-lesson-a'] }) });
    expect(screen.getByText('잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.')).toBeInTheDocument();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
  });

  it('runs the stage loop on a hidden canvas while mounted and stops it on leaving', () => {
    const cancel = vi.fn();
    let pending = 0;
    vi.stubGlobal('requestAnimationFrame', () => ++pending);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const { store } = renderBattle();
    const canvas = document.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas?.width).toBe(320);
    expect(canvas?.height).toBe(180);
    expect(canvas?.closest('.plate')).not.toBeNull();
    expect(pending).toBeGreaterThan(0);
    act(() => store.go({ name: 'map' }));
    expect(document.querySelector('canvas')).toBeNull();
    expect(cancel).toHaveBeenCalled();
  });

  it('lists only the title for a boss whose reward has no cosmetic, drawing an unknown boss with the default sprite (R11b)', async () => {
    const bundle = makeTestBundle();
    const boss = bundle.bosses['c01-boss'];
    if (boss === undefined) throw new Error('fixture boss missing');
    const chapter = bundle.chapters[0];
    if (chapter === undefined) throw new Error('fixture chapter missing');
    bundle.bosses = { 'c05-boss': { ...boss, id: 'c05-boss', reward: { title: '무성객 격파자', cosmetic: null, titleAliases: [] } } };
    chapter.nodes = chapter.nodes.map((n) => (n.kind === 'boss' ? { ...n, bossId: 'c05-boss' } : n));

    const runner = new FakeRunner();
    const { user, store } = renderBattle({ runner, bundle });
    await compilerReady();
    await attack(user, bundle, true);
    await attack(user, bundle, true);
    await user.click(button(FINISHER));
    runner.respondWith(okResponse(['boss\n'], { passed: [true] }));
    await user.click(button(CAST));
    const banner = await screen.findByRole('region', { name: '전투에서 이겼습니다.' });
    expect(within(banner).getByText('칭호: 무성객 격파자')).toBeInTheDocument();
    expect(within(banner).queryByText(/^외형/)).not.toBeInTheDocument();
    expect(save(store).player.cosmetics).toEqual([]);
  });
});
