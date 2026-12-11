import { describe, expect, it } from 'vitest';
import { fixedClock } from './ports.ts';
import { newSave } from './save/save.ts';
import type { SaveData } from './save/schema.ts';
import { makeBundle } from './test-fixtures.ts';
import { normalizeTitles } from './titles.ts';

const bundle = makeBundle();
const boss = bundle.bosses['c01-boss'];
if (boss === undefined) throw new Error('fixture boss');
boss.reward = { title: '새 칭호', cosmetic: null, titleAliases: ['옛 칭호'] };

function saveWith(titles: string[], equippedTitle: string | null): SaveData {
  const save = newSave('견습생', null, fixedClock('2026-12-06T09:00:00.000Z'));
  return { ...save, player: { ...save.player, titles, equippedTitle } };
}

describe('normalizeTitles', () => {
  it('renames an old title and the worn one', () => {
    const out = normalizeTitles(saveWith(['옛 칭호'], '옛 칭호'), bundle);
    expect(out.player.titles).toEqual(['새 칭호']);
    expect(out.player.equippedTitle).toBe('새 칭호');
  });

  it('keeps one copy when both names are held', () => {
    const out = normalizeTitles(saveWith(['옛 칭호', '새 칭호'], null), bundle);
    expect(out.player.titles).toEqual(['새 칭호']);
  });

  it('keeps titles it does not know', () => {
    const out = normalizeTitles(saveWith(['다른 칭호'], '다른 칭호'), bundle);
    expect(out.player.titles).toEqual(['다른 칭호']);
    expect(out.player.equippedTitle).toBe('다른 칭호');
  });

  it('returns the same save when nothing changes', () => {
    const save = saveWith(['새 칭호', '다른 칭호'], '새 칭호');
    expect(normalizeTitles(save, bundle)).toBe(save);
  });

  it('is idempotent', () => {
    const first = normalizeTitles(saveWith(['옛 칭호', '새 칭호'], '옛 칭호'), bundle);
    expect(normalizeTitles(first, bundle)).toBe(first);
  });
});
