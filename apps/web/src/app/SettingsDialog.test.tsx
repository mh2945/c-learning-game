import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { loadPrefs } from '../state/prefs.ts';
import { renderApp } from '../test/render.tsx';
import { TopBar } from './TopBar.tsx';

async function openSettings(options: Parameters<typeof renderApp>[1] = {}) {
  const rendered = renderApp(<TopBar title="지도" />, options);
  await rendered.user.click(screen.getByRole('button', { name: '설정' }));
  return { ...rendered, dialog: screen.getByRole('dialog', { name: '설정' }) };
}

describe('SettingsDialog', () => {
  it('opens as a modal from the top bar with the current settings checked', async () => {
    const { dialog } = await openSettings();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('radio', { name: '24px (기본)' })).toBeChecked();
    expect(within(dialog).getByRole('radio', { name: '시스템 설정 따름' })).toBeChecked();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('switches the editor to 12px and remembers it', async () => {
    const { user, dialog } = await openSettings();
    expect(document.documentElement).toHaveAttribute('data-editor', '24');
    await user.click(within(dialog).getByRole('radio', { name: '12px' }));
    expect(loadPrefs(localStorage)).toEqual({ editorFontPx: 12 });
    expect(document.documentElement).toHaveAttribute('data-editor', '12');
    expect(within(dialog).getByRole('radio', { name: '12px' })).toBeChecked();
  });

  it('turns reduced motion on in the save', async () => {
    const { user, store, dialog } = await openSettings();
    await user.click(within(dialog).getByRole('radio', { name: '켜기' }));
    expect(store.getState().save?.settings.reducedMotion).toBe('on');
    await user.click(within(dialog).getByRole('radio', { name: '끄기' }));
    expect(store.getState().save?.settings.reducedMotion).toBe('off');
  });

  it('explains why motion cannot be set before a game exists', async () => {
    const { dialog } = await openSettings({ save: null });
    expect(within(dialog).getByRole('radio', { name: '켜기' })).toBeDisabled();
    expect(within(dialog).getByText('게임을 시작하면 바꿀 수 있습니다.')).toBeInTheDocument();
  });

  it('closes on Escape and returns focus to the settings button', async () => {
    const { user } = await openSettings();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '설정' })).toHaveFocus();
  });

  it('closes from its own button too', async () => {
    const { user, dialog } = await openSettings();
    await user.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '설정' })).toHaveFocus();
  });
});
