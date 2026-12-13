import { fixedClock, newSave, type ContentBundle, type SaveData } from '@clg/core';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeTestBundle, makeTwoBookBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';
import { CharacterScreen } from './CharacterScreen.tsx';

const EMPTY = '1장 보스를 물리치면 첫 칭호를 받습니다.';
const TITLE = '무성객 격파자';

interface SaveOptions {
  totalXp?: number;
  titles?: string[];
  equippedTitle?: string | null;
  cosmetics?: string[];
  mastery?: Record<string, number>;
}

function saveWith(opts: SaveOptions = {}): SaveData {
  const base = newSave(TEST_PLAYER, 'mudang', fixedClock(TEST_NOW));
  return {
    ...base,
    player: {
      ...base.player,
      totalXp: opts.totalXp ?? base.player.totalXp,
      titles: opts.titles ?? base.player.titles,
      equippedTitle: opts.equippedTitle ?? base.player.equippedTitle,
      cosmetics: opts.cosmetics ?? base.player.cosmetics,
    },
    progress: { ...base.progress, mastery: opts.mastery ?? base.progress.mastery },
  };
}

/** The test bundle with every boss giving no cosmetic (as chapters 2 to 6 do). */
function bundleWithoutCosmetics(): ContentBundle {
  const bundle = makeTestBundle();
  for (const [id, boss] of Object.entries(bundle.bosses)) {
    bundle.bosses[id] = { ...boss, reward: { ...boss.reward, cosmetic: null } };
  }
  return bundle;
}

function renderCharacter(save: SaveData, bundle?: ContentBundle) {
  return renderApp(<CharacterScreen />, { save, screen: { name: 'character' }, ...(bundle ? { bundle } : {}) });
}

describe('CharacterScreen', () => {
  it('is one screen with one title, and goes back to the map', async () => {
    const { user, store } = renderCharacter(saveWith());
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['캐릭터']);
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('shows the level, the experience meter and what is left to the next level', () => {
    renderCharacter(saveWith({ totalXp: 60 }));
    expect(screen.getByText('레벨 2')).toBeInTheDocument();
    const xp = screen.getByRole('meter', { name: '경험치' });
    expect(xp).toHaveAttribute('aria-valuemin', '0');
    expect(xp).toHaveAttribute('aria-valuenow', '10');
    expect(xp).toHaveAttribute('aria-valuemax', '141');
    expect(screen.getByText('다음 레벨까지 131')).toBeInTheDocument();
  });

  it("shows each chapter's concept mastery as a meter and a number, named from the bundle", () => {
    renderCharacter(saveWith({ mastery: { 'c01.printf': 63 } }));
    const first = screen.getByRole('table', { name: '1장 첫 장' });
    const printf = within(first).getByRole('meter', { name: 'printf 출력 숙련도' });
    expect(printf).toHaveAttribute('aria-valuenow', '63');
    expect(printf).toHaveAttribute('aria-valuemax', '100');
    expect(within(first).getByRole('rowheader', { name: 'printf 출력' })).toBeInTheDocument();
    expect(within(first).getByText('63')).toBeInTheDocument();
    expect(within(first).getByRole('meter', { name: '주석 숙련도' })).toHaveAttribute('aria-valuenow', '0');
    const second = screen.getByRole('table', { name: '2장 둘째 장' });
    expect(within(second).getByRole('meter', { name: '변수 숙련도' })).toHaveAttribute('aria-valuenow', '0');
  });

  it('shows the battle hp of the level', () => {
    renderCharacter(saveWith({ totalXp: 191 }));
    expect(screen.getByText('전투 체력 120')).toBeInTheDocument();
  });

  it('draws the hero large, as a labelled picture', () => {
    renderCharacter(saveWith());
    const hero = screen.getByRole('img', { name: '주인공, 무당 제자' });
    expect(hero.tagName).toBe('CANVAS');
    expect(hero).toHaveAttribute('width', '44');
    expect(hero).toHaveAttribute('height', '35');
    expect(hero).toHaveStyle({ width: '264px', height: '210px' });
  });

  it('shows the faction identity title when no title is worn, and the faction in the hero label', () => {
    const base = saveWith();
    renderCharacter({ ...base, player: { ...base.player, faction: 'mudang' } });
    expect(screen.getByText('무당 견습 검객')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '주인공, 무당 제자' })).toBeInTheDocument();
  });

  it('changes the faction from the shelf and announces it', async () => {
    const base = saveWith();
    const { user, store } = renderCharacter({ ...base, player: { ...base.player, faction: 'mudang' } });
    await user.click(screen.getByRole('radio', { name: '마교' }));
    expect(store.getState().save?.player.faction).toBe('magyo');
    expect(screen.getByRole('status')).toHaveTextContent('문파를 바꿨습니다');
    expect(screen.getByText('마교 신입 교도')).toBeInTheDocument();
  });

  it('announces every faction change again, not only the first', async () => {
    const base = saveWith();
    const { user } = renderCharacter({ ...base, player: { ...base.player, faction: 'mudang' } });
    const status = screen.getByRole('status');
    await user.click(screen.getByRole('radio', { name: '마교' }));
    const first = within(status).getByText('문파를 바꿨습니다');
    await user.click(screen.getByRole('radio', { name: '무당' }));
    const second = within(status).getByText('문파를 바꿨습니다');
    // A new node inside the same live region, so screen readers speak it again.
    expect(second).not.toBe(first);
    expect(screen.getByRole('status')).toBe(status);
  });

  it('equips an owned title and takes it off again', async () => {
    const { user, store } = renderCharacter(saveWith({ titles: [TITLE] }));
    const group = screen.getByRole('radiogroup', { name: '칭호' });
    expect(within(group).getByRole('radio', { name: '없음' })).toBeChecked();
    await user.click(within(group).getByRole('radio', { name: TITLE }));
    expect(store.getState().save?.player.equippedTitle).toBe(TITLE);
    expect(within(group).getByRole('radio', { name: TITLE })).toBeChecked();
    await user.click(within(group).getByRole('radio', { name: '없음' }));
    expect(store.getState().save?.player.equippedTitle).toBeNull();
  });

  it('shows the empty state when there is no title and no cosmetic yet', () => {
    renderCharacter(saveWith());
    expect(screen.getByText(EMPTY)).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: '칭호' })).toBeNull();
  });

  it('names the red cape and marks it as the boss reward it is', () => {
    renderCharacter(saveWith({ titles: [TITLE], cosmetics: ['cape-red'] }));
    const cosmetics = screen.getByRole('list', { name: '외형' });
    const cape = within(cosmetics).getByRole('listitem');
    expect(cape).toHaveTextContent('붉은 피풍의');
    expect(cape).toHaveTextContent('보스 보상');
    expect(cape).toHaveAttribute('data-boss-reward', 'true');
    expect(screen.queryByText(EMPTY)).toBeNull();
    expect(screen.getByRole('img', { name: '주인공, 무당 제자. 입은 외형: 붉은 피풍의' })).toBeInTheDocument();
  });

  it('copes with bosses that give no cosmetic: the empty state, without a crash', () => {
    renderCharacter(saveWith(), bundleWithoutCosmetics());
    expect(screen.getByText(EMPTY)).toBeInTheDocument();
  });

  it('shows a cosmetic it has no name for by its id, without a boss mark', () => {
    renderCharacter(saveWith({ cosmetics: ['cape-red', 'hat-unknown'] }), bundleWithoutCosmetics());
    const items = within(screen.getByRole('list', { name: '외형' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['붉은 피풍의', 'hat-unknown']);
    for (const item of items) expect(item).toHaveAttribute('data-boss-reward', 'false');
    expect(screen.queryByText('보스 보상')).toBeNull();
    // Cosmetics but no title: no title choice, and no empty-state line either.
    expect(screen.queryByRole('radiogroup', { name: '칭호' })).toBeNull();
    expect(screen.queryByText(EMPTY)).toBeNull();
    expect(screen.getByText('받은 칭호가 없습니다.')).toBeInTheDocument();
  });
});

describe('CharacterScreen with several books', () => {
  it('says which book each mastery table is of', () => {
    renderApp(<CharacterScreen />, { save: saveWith(), bundle: makeTwoBookBundle() });
    const tables = screen.getAllByRole('table').map((t) => t.querySelector('caption')?.textContent);
    expect(tables).toEqual(['C 1장 첫 장', 'C 2장 둘째 장', 'C++ 1장 C++의 첫걸음']);
  });
});
