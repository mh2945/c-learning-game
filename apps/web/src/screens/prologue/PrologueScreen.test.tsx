import { fixedClock, newSave, prologueScenes, type FactionId, type Prologue, type SaveData } from '@clg/core';
import { act, cleanup, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import { setReducedMotion } from '../../state/save-actions.ts';
import type { Screen } from '../../state/store.ts';
import { CODE_SCENE, makeBundleWithPrologues } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';

const TITLE = '첫 장의 서막';
const PROLOGUE: Screen = { name: 'prologue', chapterId: 'c01', next: 'map', replay: false };

function chapterOnePrologue(): Prologue {
  const prologue = makeBundleWithPrologues().chapters[0]?.prologue;
  if (prologue === undefined) throw new Error('the test bundle has no chapter 1 prologue');
  return prologue;
}

function saveOf(faction: FactionId): SaveData {
  return newSave(TEST_PLAYER, faction, fixedClock(TEST_NOW));
}

function renderPrologue(opts: { save?: SaveData; screen?: Screen } = {}) {
  return renderApp(<App />, { bundle: makeBundleWithPrologues(), save: saveOf('mudang'), screen: PROLOGUE, ...opts });
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const scroll = (): HTMLElement => screen.getByRole('region', { name: TITLE });
/** The polite live region the scene text is in. */
const liveRegion = (): HTMLElement => {
  const region = scroll().querySelector<HTMLElement>('[aria-live]');
  if (region === null) throw new Error('no live region on the prologue');
  return region;
};

describe('PrologueScreen', () => {
  it('titles the screen with the prologue and starts with the focus on 다음', () => {
    renderPrologue();
    expect(screen.getByRole('heading', { level: 1, name: TITLE })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(button('다음')).toHaveFocus();
  });

  it("shows only the chosen faction's scenes, in order", async () => {
    for (const faction of ['mudang', 'sorim', 'magyo'] as const) {
      const { user } = renderPrologue({ save: saveOf(faction) });
      const scenes = prologueScenes(chapterOnePrologue(), faction);
      const others = chapterOnePrologue().scenes.filter((s) => s.for !== 'shared' && s.for !== faction);
      const pages = scenes.length + 1;
      for (const [i, scene] of scenes.entries()) {
        expect(liveRegion()).toHaveTextContent(scene.text);
        expect(screen.getByRole('img', { name: `장면 위치: ${pages}개 중 ${i + 1}번째` })).toBeInTheDocument();
        for (const other of others) expect(screen.queryByText(other.text)).toBeNull();
        await user.click(button('다음'));
      }
      expect(screen.getByRole('heading', { level: 2, name: '실제 역사' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: `장면 위치: ${pages}개 중 ${pages}번째` })).toBeInTheDocument();
      cleanup();
    }
  });

  it('names the speaker of a spoken scene on a slip, and gives a narrated scene none', async () => {
    const { user } = renderPrologue();
    expect(liveRegion()).toHaveTextContent('강호에 C 검법이 전해집니다.');
    expect(screen.queryByRole('figure')).toBeNull();

    await user.click(button('다음'));
    const spoken = screen.getByRole('figure', { name: '청운 검선의 말' });
    expect(spoken).toHaveTextContent('왔는가. 첫 초식은 인사일세.');
    expect(within(spoken).getByText('청운 검선')).toHaveClass('prologue__slip');
    // The words exactly as written, with no quotation marks around them: the slip says who speaks.
    expect(within(spoken).getByText('왔는가. 첫 초식은 인사일세.')).toHaveClass('prologue__text');
  });

  it('keeps the scene text in a polite live region that stays mounted', async () => {
    const { user } = renderPrologue();
    const region = liveRegion();
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('강호에 C 검법이 전해집니다.').closest('[aria-live]')).toBe(region);
    await user.click(button('다음'));
    expect(liveRegion()).toBe(region);
    expect(within(region).getByText('왔는가. 첫 초식은 인사일세.')).toBeInTheDocument();
  });

  it('describes 다음 by the scene in view, so a screen reader hears the first scene too', async () => {
    const { user } = renderPrologue();
    // The live region announces only what changes; the first scene is read from the focused button.
    expect(button('다음')).toHaveFocus();
    expect(button('다음')).toHaveAccessibleDescription('강호에 C 검법이 전해집니다.');
    await user.click(button('다음'));
    expect(button('다음')).toHaveAccessibleDescription('청운 검선의 말 왔는가. 첫 초식은 인사일세.');
  });

  it('shows code in a scene literally', async () => {
    const { user } = renderPrologue();
    await user.click(button('다음'));
    await user.click(button('다음'));
    expect(screen.getByText(CODE_SCENE)).toBeInTheDocument();
    expect(liveRegion()).toHaveTextContent('<stdio.h>');
    expect(liveRegion()).toHaveTextContent('printf("%d\\n")');
  });

  it('ends with the real history: each year, fact and a source link named by its site', async () => {
    const { user } = renderPrologue();
    for (let i = 0; i < 4; i++) await user.click(button('다음'));

    const heading = screen.getByRole('heading', { level: 2, name: '실제 역사' });
    // The 다음 button that had the focus is gone; the box's heading takes it.
    expect(heading).toHaveFocus();
    expect(screen.queryByRole('button', { name: '다음' })).toBeNull();
    const box = screen.getByRole('region', { name: '실제 역사' });
    expect(box.querySelector('.prologue__slip')).toBeNull();

    const entries = within(box).getAllByRole('listitem');
    expect(entries).toHaveLength(3);
    const expected = [
      { year: '1972', site: 'Wikipedia' },
      { year: '1974', site: 'Nokia Bell Labs' },
      { year: '1978', site: 'cppreference' },
    ];
    for (const [i, entry] of chapterOnePrologue().history.entries()) {
      const item = within(entries[i] as HTMLElement);
      expect(item.getByText(expected[i]?.year ?? '')).toBeInTheDocument();
      expect(item.getByText(entry.fact)).toBeInTheDocument();
      const link = item.getByRole('link', { name: expected[i]?.site ?? '' });
      expect(link).toHaveAttribute('href', entry.source);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).toHaveAccessibleDescription('출처 링크는 새 탭에서 열립니다.');
    }
  });

  it('비급 펼치기 finishes the prologue', async () => {
    const { user, store } = renderPrologue();
    const finish = vi.spyOn(store, 'finishPrologue');
    for (let i = 0; i < 4; i++) await user.click(button('다음'));
    await user.click(button('비급 펼치기'));
    expect(finish).toHaveBeenCalledTimes(1);
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(store.getState().save?.progress.seenPrologues).toEqual(['c01']);
  });

  it('건너뛰기 finishes the prologue from any scene, the history included', async () => {
    for (let at = 0; at <= 4; at++) {
      const { user, store } = renderPrologue();
      const finish = vi.spyOn(store, 'finishPrologue');
      for (let i = 0; i < at; i++) await user.click(button('다음'));
      await user.click(button('건너뛰기'));
      expect(finish, `skipped at page ${at + 1}`).toHaveBeenCalledTimes(1);
      expect(store.getState().screen).toEqual({ name: 'map' });
      cleanup();
    }
  });

  it('one key press does one thing', async () => {
    const { user, store } = renderPrologue();
    // Kept on the prologue, so what each key did stays on screen.
    const finish = vi.spyOn(store, 'finishPrologue').mockImplementation(() => {});

    // Enter on the focused 다음: exactly one scene on.
    expect(button('다음')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(liveRegion()).toHaveTextContent('왔는가. 첫 초식은 인사일세.');
    expect(finish).not.toHaveBeenCalled();

    // Space on the focused 건너뛰기: the skip only, no scene change.
    button('건너뛰기').focus();
    await user.keyboard(' ');
    expect(finish).toHaveBeenCalledTimes(1);
    expect(liveRegion()).toHaveTextContent('왔는가. 첫 초식은 인사일세.');

    // Escape on the focused 다음: the skip, and the scene stays.
    button('다음').focus();
    await user.keyboard('{Escape}');
    expect(finish).toHaveBeenCalledTimes(2);
    expect(liveRegion()).toHaveTextContent('왔는가. 첫 초식은 인사일세.');

    // With the focus off the buttons: Enter and Space go on one scene each, Escape skips.
    act(() => scroll().focus());
    await user.keyboard('{Enter}');
    expect(liveRegion()).toHaveTextContent(CODE_SCENE);
    await user.keyboard(' ');
    expect(liveRegion()).toHaveTextContent('그 인사, 내가 삼켜 주마.');
    expect(finish).toHaveBeenCalledTimes(2);
    await user.keyboard('{Escape}');
    expect(finish).toHaveBeenCalledTimes(3);

    // On to the history, where the focus is on its heading; Enter there goes on into the manual.
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { level: 2, name: '실제 역사' })).toHaveFocus();
    expect(finish).toHaveBeenCalledTimes(3);
    await user.keyboard('{Enter}');
    expect(finish).toHaveBeenCalledTimes(4);
  });

  it('unrolls on opening, and starts unrolled when motion is reduced', () => {
    renderPrologue();
    const unrolling = scroll().querySelector('.prologue__scroll');
    expect(unrolling).toHaveClass('prologue__scroll--unroll');
    expect(unrolling).not.toHaveClass('prologue__scroll--open');
    cleanup();

    renderPrologue({ save: setReducedMotion(saveOf('mudang'), 'on') });
    expect(document.documentElement).toHaveAttribute('data-motion', 'reduce');
    const still = scroll().querySelector('.prologue__scroll');
    expect(still).toHaveClass('prologue__scroll--open');
    expect(still).not.toHaveClass('prologue__scroll--unroll');
  });
});
