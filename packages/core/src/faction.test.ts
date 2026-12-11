import { describe, it, expect } from 'vitest';
import { setFaction } from './faction.ts';
import { newSave } from './save/save.ts';
import { fixedClock } from './ports.ts';

const clock = fixedClock('2026-12-06T09:00:00.000Z');

describe('setFaction', () => {
  it('changes only player.faction', () => {
    const s = newSave('검객', 'mudang', clock);
    const t = setFaction(s, 'magyo');
    expect(t.player.faction).toBe('magyo');
    expect(t).toEqual({ ...s, player: { ...s.player, faction: 'magyo' } });
  });
  it('returns the same object for the same faction', () => {
    const s = newSave('검객', 'sorim', clock);
    expect(setFaction(s, 'sorim')).toBe(s);
  });
});
