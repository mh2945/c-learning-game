import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App.tsx';
import { renderApp } from '../../test/render.tsx';

async function openDialog() {
  const rendered = renderApp(<App />, { save: null });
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

  it('starts with the chosen faction', async () => {
    const { user, store, dialog } = await openDialog();
    await user.type(within(dialog).getByRole('textbox', { name: '이름' }), '견습생');
    await user.click(within(dialog).getByRole('radio', { name: '소림' }));
    const start = within(dialog).getByRole('button', { name: '시작하기' });
    expect(start).not.toHaveAttribute('aria-disabled');
    await user.click(start);
    expect(store.getState().save?.player.faction).toBe('sorim');
    expect(store.getState().screen).toEqual({ name: 'map' });
  });
});
