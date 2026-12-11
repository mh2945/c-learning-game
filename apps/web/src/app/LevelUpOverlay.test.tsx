import { fixedClock, newSave } from '@clg/core';
import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useGame } from '../state/GameProvider.tsx';
import { setReducedMotion } from '../state/save-actions.ts';
import type { GameStore } from '../state/store.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../test/render.tsx';
import { App } from './App.tsx';
import { LevelUpOverlay } from './LevelUpOverlay.tsx';
import { TopBar } from './TopBar.tsx';

const levelText = (n: number): string => `레벨이 올랐습니다. 이제 레벨 ${n}입니다.`;

/** As if an action had just earned XP and reached `level`: one store update, as core actions make it. */
function reachLevel(store: GameStore, level: number): void {
  act(() => {
    store.apply((save) => ({
      save: { ...save, player: { ...save.player, totalXp: save.player.totalXp + 50 } },
      reward: { xp: 50, levelsGained: [level], completed: [], titles: [], cosmetics: [] },
    }));
  });
}

/**
 * A screen with the overlay above it, as App places it. Once XP is earned, `keepOpener: false` takes
 * the screen's button away and `resultPanel` brings in a `[data-autofocus]` control that stays (as the
 * quiz result does).
 */
function Behind({ keepOpener = true, resultPanel = false }: { keepOpener?: boolean; resultPanel?: boolean }) {
  const levelUp = useGame((s) => s.levelUp);
  const earned = useGame((s) => (s.save?.player.totalXp ?? 0) > 0);
  return (
    <>
      <main>
        <TopBar title="시험 화면" />
        {(keepOpener || !earned) && <button type="button">답 내기</button>}
        {resultPanel && earned && (
          <button type="button" data-autofocus>
            지도로
          </button>
        )}
      </main>
      {levelUp !== null && <LevelUpOverlay level={levelUp} />}
    </>
  );
}

function reducedMotionSave() {
  return setReducedMotion(newSave(TEST_PLAYER, null, fixedClock(TEST_NOW)), 'on');
}

describe('LevelUpOverlay', () => {
  it('announces the new level in a modal dialog with focus on 계속하기', () => {
    const { store } = renderApp(<Behind />);
    reachLevel(store, 3);
    const dialog = screen.getByRole('dialog', { name: levelText(3) });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText(levelText(3))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '계속하기' })).toHaveFocus();
  });

  it('closes on Escape and gives focus back to the button pressed before it opened', async () => {
    const { store, user } = renderApp(<Behind />);
    const opener = screen.getByRole('button', { name: '답 내기' });
    await user.click(opener);
    expect(opener).toHaveFocus();
    reachLevel(store, 3);
    await user.keyboard('{Escape}');
    expect(store.getState().levelUp).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('closes on 계속하기 and focuses the screen title when that button has gone', async () => {
    const { store, user } = renderApp(<Behind keepOpener={false} />);
    await user.click(screen.getByRole('button', { name: '답 내기' }));
    reachLevel(store, 2);
    expect(screen.queryByRole('button', { name: '답 내기' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '계속하기' }));
    expect(store.getState().levelUp).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: '시험 화면' })).toHaveFocus();
  });

  it("prefers the screen's [data-autofocus] control when it closes", async () => {
    const { store, user } = renderApp(<Behind resultPanel />);
    await user.click(screen.getByRole('button', { name: '답 내기' }));
    reachLevel(store, 2);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '지도로' })).toHaveFocus();
  });

  it('plays the level-up on a canvas in a plate, hidden from assistive technology', () => {
    const { store } = renderApp(<Behind />);
    reachLevel(store, 4);
    const dialog = screen.getByRole('dialog', { name: levelText(4) });
    const canvas = dialog.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas?.closest('.plate')).not.toBeNull();
  });

  it('shows the battle hp the new level gives, with or without motion', () => {
    const { store } = renderApp(<Behind />);
    reachLevel(store, 3);
    expect(screen.getByText('전투 체력 110 → 120')).toBeInTheDocument();
  });

  it('describes the dialog with the battle hp line', () => {
    const { store } = renderApp(<Behind />);
    reachLevel(store, 3);
    expect(screen.getByRole('dialog', { name: levelText(3) })).toHaveAccessibleDescription(/전투 체력/);
  });

  it('shows the battle hp line when motion is reduced', () => {
    const { store } = renderApp(<Behind />, { save: reducedMotionSave() });
    reachLevel(store, 3);
    expect(screen.getByText('전투 체력 110 → 120')).toBeInTheDocument();
  });

  it('shows only the words when motion is reduced', () => {
    const { store } = renderApp(<Behind />, { save: reducedMotionSave() });
    reachLevel(store, 3);
    const dialog = screen.getByRole('dialog', { name: levelText(3) });
    expect(dialog.querySelector('canvas')).toBeNull();
    expect(screen.getByRole('button', { name: '계속하기' })).toHaveFocus();
  });

  it('opens over any screen of the app when the store records a level up', () => {
    const { store } = renderApp(<App />, { screen: { name: 'map' } });
    reachLevel(store, 2);
    expect(screen.getByRole('dialog', { name: levelText(2) })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
