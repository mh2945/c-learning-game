import { fixedClock, newSave, type FactionId } from '@clg/core';
import { cleanup, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App.tsx';
import type { Screen } from '../../state/store.ts';
import { makeBundleWithEnding } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const EPILOGUE: Screen = { name: 'epilogue', chapterId: 'c01' };

function renderEpilogue(faction: FactionId = 'mudang', at: Screen = EPILOGUE) {
  return renderApp(<App />, {
    bundle: makeBundleWithEnding(),
    save: newSave(TEST_PLAYER, faction, fixedClock(TEST_NOW)),
    screen: at,
  });
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name });

describe('EpilogueScreen', () => {
  it("shows the shared scenes and the chosen faction's, and no page of history", async () => {
    for (const [faction, words] of [['mudang', '잘 적었네.'], ['sorim', '잘 적었소.'], ['magyo', '잘 적었다.']] as const) {
      const { user, store } = renderEpilogue(faction);
      const before = store.getState().save?.progress;
      expect(screen.getByRole('heading', { level: 1, name: '남은 기록' })).toBeInTheDocument();
      expect(screen.getByText('불이 다시 켜집니다.')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: '장면 위치: 3개 중 1번째' })).toBeInTheDocument();
      await user.click(button('다음'));
      expect(screen.getByText(words)).toBeInTheDocument();
      await user.click(button('다음'));
      expect(screen.getByText('마지막 장은 비어 있습니다.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '다음' })).toBeNull();
      expect(screen.queryByRole('heading', { name: '실제 역사' })).toBeNull();
      // The last scene's button keeps the focus the one before it had, and the story ends on the map.
      expect(button('지도로')).toHaveFocus();
      await user.click(button('지도로'));
      expect(store.getState().screen).toEqual({ name: 'map' });
      expect(store.getState().save?.progress).toEqual(before);
      cleanup();
    }
  });

  it('건너뛰기 and Escape leave for the map', async () => {
    const skipped = renderEpilogue();
    await skipped.user.click(button('건너뛰기'));
    expect(skipped.store.getState().screen).toEqual({ name: 'map' });
    cleanup();
    const escaped = renderEpilogue();
    await escaped.user.keyboard('{Escape}');
    expect(escaped.store.getState().screen).toEqual({ name: 'map' });
  });

  it('says so when the chapter has no ending', async () => {
    const { user, store } = renderEpilogue('mudang', { name: 'epilogue', chapterId: 'c02' });
    expect(screen.getByText('이 장의 맺음말을 찾지 못했습니다.')).toBeInTheDocument();
    await user.click(button('지도로'));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });
});
