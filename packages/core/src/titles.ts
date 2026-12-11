import type { ContentBundle } from './schema/content.ts';
import type { SaveData } from './save/schema.ts';

/**
 * Renames titles the save holds under an old name (a boss reward's `titleAliases`) to the current one.
 * A title held under both names is kept once, in the order first met. Returns the same object when
 * nothing changes.
 */
export function normalizeTitles(save: SaveData, bundle: ContentBundle): SaveData {
  const current = new Map<string, string>();
  for (const boss of Object.values(bundle.bosses)) {
    const { title, titleAliases } = boss.reward;
    if (title === null) continue;
    for (const alias of titleAliases) current.set(alias, title);
  }
  const rename = (title: string): string => current.get(title) ?? title;

  const titles = [...new Set(save.player.titles.map(rename))];
  const equipped = save.player.equippedTitle;
  const equippedTitle = equipped === null ? null : rename(equipped);
  const same =
    titles.length === save.player.titles.length &&
    titles.every((t, i) => t === save.player.titles[i]) &&
    equippedTitle === equipped;
  if (same) return save;
  return { ...save, player: { ...save.player, titles, equippedTitle } };
}
