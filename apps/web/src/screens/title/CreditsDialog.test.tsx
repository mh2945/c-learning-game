import galmuriLicence from '@galmuri/LICENSE.txt?raw';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import gameLicence from '../../../../../LICENSE?raw';
import { App } from '../../app/App.tsx';
import { renderApp } from '../../test/render.tsx';
import pixelfxLicence from '../../vendor/pixelfx/LICENSE?raw';
import pixelfxNotice from '../../vendor/pixelfx/NOTICE.md?raw';

const CARRIED = import.meta.glob<string>('../../../public/licenses/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
});
/** Every word of a file in its order: the copy may drop spaces at line ends, nothing else. */
const words = (text: string): string => text.split(/\s+/).join(' ').trim();
const notice = (name: string): string => words(CARRIED[`../../../public/licenses/${name}`] ?? '');

async function openCredits() {
  const { user } = renderApp(<App />);
  const opener = screen.getByRole('button', { name: '이 게임에 쓴 것들' });
  await user.click(opener);
  return { user, opener, dialog: screen.getByRole('dialog', { name: '이 게임에 쓴 것들' }) };
}

describe('이 게임에 쓴 것들', () => {
  it('names what the game is made with, and links each licence the game carries', async () => {
    const { user, opener, dialog } = await openCredits();
    const links = within(dialog).getAllByRole('link');
    const files = links.map((link) => link.getAttribute('href') ?? '');
    for (const file of ['llvm', 'yowasp', 'wasi-libc', 'galmuri', 'pixelfx']) {
      expect(files).toContain(`/licenses/${file}.txt`);
      expect(notice(`${file}.txt`).length).toBeGreaterThan(500);
    }
    // A licence is read beside the game, not in its place.
    for (const link of links) expect(link).toHaveAttribute('target', '_blank');

    await user.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('says on what terms the game itself may be used, and where to report a mistake', async () => {
    const { dialog } = await openCredits();
    const link = (name: string) => within(dialog).getByRole('link', { name });
    expect(link('코드 (MIT)')).toHaveAttribute('href', '/licenses/game.txt');
    expect(notice('game.txt')).toBe(words(gameLicence));
    expect(link('글과 그림 (CC BY-NC-SA 4.0)')).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ko',
    );
    expect(link('GitHub')).toHaveAttribute('href', 'https://github.com/mh2945/c-learning-game');
  });

  it('carries the licences of the installed font and of the effects word for word', () => {
    expect(notice('galmuri.txt')).toContain(words(galmuriLicence));
    expect(notice('pixelfx.txt')).toContain(words(pixelfxLicence));
    expect(notice('pixelfx.txt')).toContain(words(pixelfxNotice));
  });
});
