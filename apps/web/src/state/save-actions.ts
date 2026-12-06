import type { SaveData } from '@clg/core';

// The only save changes the web makes itself; all game progress goes through core actions.
// Each returns a new save, or the input itself when nothing changes (so the store writes nothing).

export function markExported(save: SaveData, now: Date): SaveData {
  return { ...save, settings: { ...save.settings, lastExportAt: now.toISOString() } };
}

export function setReducedMotion(save: SaveData, value: SaveData['settings']['reducedMotion']): SaveData {
  if (save.settings.reducedMotion === value) return save;
  return { ...save, settings: { ...save.settings, reducedMotion: value } };
}

/** Equips an owned title, or takes the title off with `null`. A title the player lacks changes nothing. */
export function equipTitle(save: SaveData, title: string | null): SaveData {
  if (title !== null && !save.player.titles.includes(title)) return save;
  if (save.player.equippedTitle === title) return save;
  return { ...save, player: { ...save.player, equippedTitle: title } };
}
