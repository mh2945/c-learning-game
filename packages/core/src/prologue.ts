import type { ChapterId, FactionId } from './schema/ids.ts';
import type { ContentBundle, Epilogue, PrologueScene } from './schema/content.ts';
import type { SaveData } from './save/schema.ts';

/** Scenes of a prologue or an epilogue shown to a player: shared ones plus the player's faction's, in file order. */
export function prologueScenes(prologue: Epilogue, faction: FactionId | null): PrologueScene[] {
  return prologue.scenes.filter((s) => s.for === 'shared' || s.for === faction);
}

/** True when the chapter has a prologue the player has not seen yet. */
export function pendingPrologue(save: SaveData, bundle: ContentBundle, chapterId: ChapterId): boolean {
  const chapter = bundle.chapters.find((c) => c.id === chapterId);
  if (!chapter?.prologue) return false;
  return !save.progress.seenPrologues.includes(chapterId);
}

/** Records a seen prologue; returns the same object when it was already recorded. */
export function markPrologueSeen(save: SaveData, chapterId: ChapterId): SaveData {
  if (save.progress.seenPrologues.includes(chapterId)) return save;
  return {
    ...save,
    progress: { ...save.progress, seenPrologues: [...save.progress.seenPrologues, chapterId] },
  };
}
