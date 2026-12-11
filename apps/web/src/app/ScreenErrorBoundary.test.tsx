import { fixedClock, newSave } from '@clg/core';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TEST_NOW, renderApp } from '../test/render.tsx';
import { App } from './App.tsx';
import { ScreenErrorBoundary } from './ScreenErrorBoundary.tsx';

// A screen that cannot draw: the character screen, here, always throws.
vi.mock('../screens/character/CharacterScreen.tsx', () => ({
  CharacterScreen: () => {
    throw new Error('cannot draw');
  },
}));

const HEADING = '이 화면을 그리지 못했습니다';
const WHAT_HAPPENED =
  '화면을 그리는 중에 오류가 났습니다. 지금까지의 진행도는 그대로 있습니다. 지도로 돌아가거나 새로 고치십시오.';

describe('ScreenErrorBoundary', () => {
  it('says what happened in place of a screen that failed, and takes the learner back to the map', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports the error it caught
    const { user, store } = renderApp(<App />, {
      save: newSave('견습생', 'mudang', fixedClock(TEST_NOW)),
      screen: { name: 'character' },
    });
    expect(screen.getByRole('heading', { level: 1, name: HEADING })).toHaveFocus();
    expect(screen.getByText(WHAT_HAPPENED)).toBeInTheDocument();

    // Keyed by the screen: the map that follows draws as usual.
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(screen.getByRole('heading', { level: 1, name: '지도' })).toBeInTheDocument();
  });

  it('reloads the page on 새로 고침', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    function Broken(): never {
      throw new Error('cannot draw');
    }
    const { user } = renderApp(
      <ScreenErrorBoundary reload={reload}>
        <Broken />
      </ScreenErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: '새로 고침' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('draws the screen itself when nothing fails', () => {
    renderApp(
      <ScreenErrorBoundary>
        <p>지도 그림</p>
      </ScreenErrorBoundary>,
    );
    expect(screen.getByText('지도 그림')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: HEADING })).toBeNull();
  });
});
