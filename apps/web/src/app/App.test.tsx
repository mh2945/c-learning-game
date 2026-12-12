import { fixedClock, newSave, serializeSave, type Reward, type SaveData } from '@clg/core';
import { act, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from '../state/save-actions.ts';
import { TEST_NOW, renderApp } from '../test/render.tsx';
import { App } from './App.tsx';
import { TopBar } from './TopBar.tsx';
import { useReducedMotion } from './useReducedMotion.ts';

const STALE_TITLE = '다른 탭에서 게임이 이어졌습니다';
const TAKE_OVER = '이 탭에서 계속하기';
const NO_REWARD: Reward = { xp: 0, levelsGained: [], completed: [], titles: [], cosmetics: [] };
const SAVE_FAILED_TEXT = '진행도를 저장하지 못했습니다. 세이브를 내보내 백업하십시오.';

function saveWithMotion(value: SaveData['settings']['reducedMotion']): SaveData {
  return setReducedMotion(newSave('견습생', 'mudang', fixedClock(TEST_NOW)), value);
}

/** Replaces matchMedia with one whose reduced-motion answer the test can flip. */
function controlSystemMotion(initial: boolean): { set(matches: boolean): void } {
  let matches = initial;
  const listeners = new Set<() => void>();
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return query === '(prefers-reduced-motion: reduce)' && matches;
      },
      media: query,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    }) as unknown as MediaQueryList;
  return {
    set(next) {
      matches = next;
      for (const listener of [...listeners]) listener();
    },
  };
}

function MotionProbe() {
  return <p>{useReducedMotion() ? '움직임 줄임' : '움직임 그대로'}</p>;
}

describe('App', () => {
  it('renders the screen inside the main landmark with no alerts', () => {
    renderApp(<App />);
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { level: 1 }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('stops play when another tab went on with the game, until the player takes it over here', async () => {
    const save = newSave('견습생', 'mudang', fixedClock(TEST_NOW));
    const { saves, store, user } = renderApp(<App />, { save, screen: { name: 'lesson', nodeId: 'c01-lesson-a' } });
    saves.raw = serializeSave({ ...save, player: { ...save.player, totalXp: 120 } });
    // A level-up this tab was about to celebrate is not saved any more: the question comes alone.
    act(() => {
      store.apply((s) => ({ save: s, reward: { ...NO_REWARD, levelsGained: [2] } }));
      saves.emitExternalChange();
    });
    const dialog = screen.getByRole('dialog', { name: STALE_TITLE });
    expect(screen.getAllByRole('dialog')).toEqual([dialog]);
    await user.keyboard('{Escape}');
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: TAKE_OVER }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: '지도' })).toHaveFocus();
    expect(store.getState().save?.player.totalXp).toBe(120);
  });

  it('warns when the progress could not be written', () => {
    const { store, saves } = renderApp(<App />);
    saves.failNextSave(new DOMException('', 'QuotaExceededError'));
    act(() => {
      store.update((s) => setReducedMotion(s, 'on'));
      store.flush();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(SAVE_FAILED_TEXT);
  });

  it('changes screens when the store does and focuses the new title', () => {
    const { store } = renderApp(<App />, { save: newSave('견습생', 'mudang', fixedClock(TEST_NOW)) });
    const titleHeading = screen.getByRole('heading', { level: 1 });
    act(() => store.go({ name: 'map' }));
    const mapHeading = screen.getByRole('heading', { level: 1 });
    expect(mapHeading).not.toBe(titleHeading);
    expect(mapHeading).toHaveFocus();
  });
});

describe('TopBar', () => {
  it('shows the caller-named back button, the title and the right-hand slot', async () => {
    const onBack = vi.fn();
    const { user } = renderApp(
      <TopBar title="첫 출력" onBack={{ label: '지도로', onClick: onBack }}>
        <span>보상 안내</span>
      </TopBar>,
    );
    expect(screen.getByRole('heading', { level: 1, name: '첫 출력' })).toHaveFocus();
    expect(screen.getByText('보상 안내')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('has no back button unless asked', () => {
    renderApp(<TopBar title="C언어 비급서" />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['설정']);
  });

  // The sticky bar must never cover the focused control: the page keeps its height clear when it
  // scrolls something into view (scroll-padding-top in base.css), and sticky columns sit below it.
  describe('its height on <html> as --topbar-h', () => {
    const topbarHeight = (): string => document.documentElement.style.getPropertyValue('--topbar-h');

    it('follows the bar as it resizes, and goes when the bar does', () => {
      let height = 60;
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 1280, height));
      const observers: (() => void)[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            observers.push(callback);
          }
          observe(): void {}
          unobserve(): void {}
          disconnect(): void {
            observers.length = 0;
          }
        },
      );
      const { unmount } = render(<TopBar title="첫 출력" />);
      expect(topbarHeight()).toBe('60px');

      height = 112; // the bar wrapped onto two lines
      act(() => observers.forEach((notify) => notify()));
      expect(topbarHeight()).toBe('112px');

      unmount();
      expect(topbarHeight()).toBe('');
      expect(observers).toHaveLength(0);
    });

    it('measures once where there is no ResizeObserver', () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 1280, 60));
      vi.stubGlobal('ResizeObserver', undefined);
      renderApp(<TopBar title="첫 출력" />);
      expect(topbarHeight()).toBe('60px');
    });
  });
});

describe('useReducedMotion', () => {
  it("reduces motion when the save says 'on'", () => {
    renderApp(
      <>
        <App />
        <MotionProbe />
      </>,
      { save: saveWithMotion('on') },
    );
    expect(document.documentElement).toHaveAttribute('data-motion', 'reduce');
    expect(screen.getByText('움직임 줄임')).toBeInTheDocument();
  });

  it("keeps full motion when the save says 'off', even if the system asks to reduce", () => {
    controlSystemMotion(true);
    renderApp(
      <>
        <App />
        <MotionProbe />
      </>,
      { save: saveWithMotion('off') },
    );
    expect(document.documentElement).toHaveAttribute('data-motion', 'full');
    expect(screen.getByText('움직임 그대로')).toBeInTheDocument();
  });

  it("follows the system setting live for 'system' and leaves the attribute off", () => {
    const system = controlSystemMotion(false);
    const { store } = renderApp(
      <>
        <App />
        <MotionProbe />
      </>,
      { save: saveWithMotion('on') },
    );
    expect(document.documentElement).toHaveAttribute('data-motion', 'reduce');
    act(() => {
      store.update((s) => setReducedMotion(s, 'system'));
    });
    expect(document.documentElement).not.toHaveAttribute('data-motion');
    expect(screen.getByText('움직임 그대로')).toBeInTheDocument();
    act(() => system.set(true));
    expect(screen.getByText('움직임 줄임')).toBeInTheDocument();
  });

  it('follows the system setting when there is no save', () => {
    controlSystemMotion(true);
    renderApp(<MotionProbe />, { save: null });
    expect(screen.getByText('움직임 줄임')).toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute('data-motion');
  });
});
