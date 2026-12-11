import { fixedClock, newSave, type SaveData } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { equipTitle, markExported, setReducedMotion } from './save-actions.ts';

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

// Frozen, so any write to the input throws (modules run in strict mode).
function frozenSave(titles: string[] = []): SaveData {
  const save = newSave('견습생', null, fixedClock('2026-12-01T09:00:00.000Z'));
  return deepFreeze({ ...save, player: { ...save.player, titles } });
}

describe('markExported', () => {
  it('records the export time in a new save', () => {
    const save = frozenSave();
    const next = markExported(save, new Date('2026-12-06T10:30:00.000Z'));
    expect(next.settings.lastExportAt).toBe('2026-12-06T10:30:00.000Z');
    expect(save.settings.lastExportAt).toBeNull();
    expect(next).toEqual({ ...save, settings: { ...save.settings, lastExportAt: '2026-12-06T10:30:00.000Z' } });
  });
});

describe('setReducedMotion', () => {
  it('sets the motion setting in a new save', () => {
    const save = frozenSave();
    const next = setReducedMotion(save, 'on');
    expect(next.settings.reducedMotion).toBe('on');
    expect(save.settings.reducedMotion).toBe('system');
    expect(setReducedMotion(next, 'off').settings.reducedMotion).toBe('off');
  });

  it('returns the same save when nothing changes, so nothing is written', () => {
    const save = frozenSave();
    expect(setReducedMotion(save, 'system')).toBe(save);
  });
});

describe('equipTitle', () => {
  it('equips an owned title and can take it off again', () => {
    const save = frozenSave(['좀 잡는 식자공']);
    const equipped = equipTitle(save, '좀 잡는 식자공');
    expect(equipped.player.equippedTitle).toBe('좀 잡는 식자공');
    expect(save.player.equippedTitle).toBeNull();
    expect(equipTitle(equipped, null).player.equippedTitle).toBeNull();
  });

  it('returns the input itself for a title the player does not own', () => {
    const save = frozenSave(['좀 잡는 식자공']);
    expect(equipTitle(save, '없는 칭호')).toBe(save);
  });
});
