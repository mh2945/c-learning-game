import type { ContentBundle } from '@clg/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App.tsx';
import { makeBundleWithPrologues } from '../../test/fixture-bundle.ts';
import { renderApp } from '../../test/render.tsx';

async function openDialog(bundle?: ContentBundle) {
  const rendered = renderApp(<App />, { save: null, ...(bundle === undefined ? {} : { bundle }) });
  await rendered.user.click(screen.getByRole('button', { name: '새로 시작하기' }));
  return { ...rendered, dialog: screen.getByRole('dialog', { name: '이름 정하기' }) };
}

describe('NewGameDialog faction choice', () => {
  it('keeps 시작하기 off and says why until a faction is chosen', async () => {
    const { user, store, dialog } = await openDialog();
    const name = within(dialog).getByRole('textbox', { name: '이름' });
    await user.type(name, '견습생');
    const start = within(dialog).getByRole('button', { name: '시작하기' });
    expect(start).toHaveAttribute('aria-disabled', 'true');
    expect(start).toHaveAccessibleDescription(/문파를 고르십시오/);
    await user.click(start);
    expect(store.getState().save).toBeNull();
    await user.type(name, '{Enter}');
    expect(store.getState().save).toBeNull();
  });

  it('moves the focus to the faction shelf on Enter with no faction chosen', async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole('textbox', { name: '이름' }), '견습생{Enter}');
    expect(within(dialog).getByRole('radio', { name: '무당' })).toHaveFocus();
  });

  it("starts with the chosen faction on the first chapter's prologue, then the map", async () => {
    const { user, store, dialog } = await openDialog(makeBundleWithPrologues());
    await user.type(within(dialog).getByRole('textbox', { name: '이름' }), '견습생');
    await user.click(within(dialog).getByRole('radio', { name: '소림' }));
    const start = within(dialog).getByRole('button', { name: '시작하기' });
    expect(start).not.toHaveAttribute('aria-disabled');
    await user.click(start);
    expect(store.getState().save?.player.faction).toBe('sorim');
    const first = store.context().bundle.chapters[0]?.id;
    expect(store.getState().screen).toEqual({ name: 'prologue', chapterId: first, next: 'map', replay: false });
    expect(screen.getByRole('heading', { level: 1, name: '첫 장의 서막' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '건너뛰기' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('starts on the map when the first chapter has no prologue', async () => {
    const { user, store, dialog } = await openDialog();
    await user.type(within(dialog).getByRole('textbox', { name: '이름' }), '견습생');
    await user.click(within(dialog).getByRole('radio', { name: '무당' }));
    await user.click(within(dialog).getByRole('button', { name: '시작하기' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });
});
