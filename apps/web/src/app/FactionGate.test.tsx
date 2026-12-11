import { fixedClock, newSave } from '@clg/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TEST_NOW, renderApp } from '../test/render.tsx';
import { App } from './App.tsx';

const clock = fixedClock(TEST_NOW);
const oldSave = newSave('견습생', null, clock);

describe('FactionGate', () => {
  it('asks for a faction before a game screen', async () => {
    const { user } = renderApp(<App />, { save: oldSave, screen: { name: 'map' } });
    const dialog = screen.getByRole('dialog', { name: '문파를 고르십시오' });
    expect(dialog).toHaveTextContent('비급서가 새로워졌습니다. 함께 수련할 문파를 고르면 이어서 할 수 있습니다.');
    expect(within(dialog).queryByRole('button', { name: /닫기|취소/ })).toBeNull();
    expect(within(dialog).getAllByRole('radio')[0]).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: '문파를 고르십시오' })).toBeInTheDocument();
  });

  it('does not ask on the title screen', () => {
    renderApp(<App />, { save: oldSave });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not ask a save that has a faction', () => {
    renderApp(<App />, { save: newSave('견습생', 'sorim', clock), screen: { name: 'map' } });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes once a faction is chosen', async () => {
    const { user, store } = renderApp(<App />, { save: oldSave, screen: { name: 'map' } });
    const dialog = screen.getByRole('dialog', { name: '문파를 고르십시오' });
    await user.click(within(dialog).getByRole('radio', { name: '소림' }));
    await user.click(within(dialog).getByRole('button', { name: '이 문파로 수련하기' }));
    expect(store.getState().save?.player.faction).toBe('sorim');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
