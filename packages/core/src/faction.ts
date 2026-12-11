import type { FactionId } from './schema/ids.ts';
import type { SaveData } from './save/schema.ts';

/** Switches the player's faction; returns the same object when nothing changes. */
export function setFaction(save: SaveData, faction: FactionId): SaveData {
  if (save.player.faction === faction) return save;
  return { ...save, player: { ...save.player, faction } };
}
