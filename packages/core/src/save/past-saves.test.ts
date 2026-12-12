import { describe, expect, it } from 'vitest';
import v1 from './fixtures/save-v1.json';
import v2 from './fixtures/save-v2.json';
import { SAVE_SCHEMA_VERSION, parseSave } from './save.ts';

// Saves written by the game itself when each version was current: v1 by the code of 55b4920 (M6), v2 by M10.
// They stand for files players still have, so never edit one to make a test pass. A new schema version
// needs a new file, written by playing with the code of that version.
const PAST_SAVES: Readonly<Record<number, Record<string, unknown>>> = { 1: v1, 2: v2 };
const versions = Array.from({ length: SAVE_SCHEMA_VERSION }, (_, i) => i + 1);

describe('saves of every version', () => {
  it.each(versions)('reads a version %i save and loses nothing in it', (version) => {
    const file = PAST_SAVES[version];
    if (file === undefined) throw new Error(`fixtures/save-v${version}.json is missing`);
    const { schemaVersion, ...content } = file;
    expect(schemaVersion).toBe(version);

    const r = parseSave(JSON.stringify(file));
    if (!r.ok) throw new Error(r.error);
    expect(r.migratedFrom).toBe(version === SAVE_SCHEMA_VERSION ? null : version);
    expect(r.save.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(r.save).toMatchObject(content);
  });

  it('gives a version 1 save no faction and no prologue seen', () => {
    const r = parseSave(JSON.stringify(v1));
    if (!r.ok) throw new Error(r.error);
    expect(r.save.player.faction).toBeNull();
    expect(r.save.progress.seenPrologues).toEqual([]);
  });
});
