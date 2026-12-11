import type { FactionId } from '../schema/ids.ts';
import type { Clock } from '../ports.ts';
import { INITIAL_STREAK } from '../review/streak.ts';
import {
  BACKUP_REMINDER_DAYS,
  MAX_SAVE_CHARS,
  SAVE_SCHEMA_VERSION,
  playerNameSchema,
  saveSchema,
  type SaveData,
} from './schema.ts';

export { MAX_SAVE_CHARS, SAVE_SCHEMA_VERSION, BACKUP_REMINDER_DAYS };

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Key v converts a version-v save into version v+1. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v1 -> v2: faction choice and prologue progress. A malformed player/progress is left for the schema to reject.
  1: (data) => {
    const { player, progress } = data;
    if (!isRecord(player) || !isRecord(progress)) return data;
    return {
      ...data,
      schemaVersion: 2,
      player: { name: player['name'], faction: null, ...omit(player, 'name') },
      progress: { ...progress, seenPrologues: [] },
    };
  },
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const omit = (o: Record<string, unknown>, key: string): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));

export type ParseResult =
  | { ok: true; save: SaveData; migratedFrom: number | null }
  | { ok: false; error: string };

/** Creates a fresh save. Throws `RangeError` (Korean message) if `name` is not a valid player name. */
export function newSave(name: string, faction: FactionId | null, clock: Clock): SaveData {
  const parsedName = playerNameSchema.safeParse(name);
  if (!parsedName.success) {
    throw new RangeError(parsedName.error.issues[0]?.message ?? '이름이 올바르지 않습니다');
  }
  const nowIso = clock.now().toISOString();
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    player: {
      name: parsedName.data,
      faction,
      totalXp: 0,
      equippedTitle: null,
      titles: [],
      cosmetics: [],
    },
    progress: {
      completedNodes: [],
      mastery: {},
      quizHistory: { seen: {}, last: {} },
      missionHints: {},
      cleanMissions: [],
      seenPrologues: [],
    },
    review: { cards: {}, streak: { ...INITIAL_STREAK }, quest: null },
    settings: { reducedMotion: 'system', lastExportAt: null },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function serializeSave(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

const fail = (error: string): ParseResult => ({ ok: false, error });

export function parseSave(
  raw: string,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
): ParseResult {
  try {
    if (raw.length > MAX_SAVE_CHARS) return fail('세이브 파일이 너무 큽니다');
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return fail('JSON 형식이 아닙니다');
    }
    if (typeof json !== 'object' || json === null || Array.isArray(json)) {
      return fail('세이브 파일 형식이 아닙니다');
    }
    let data = json as Record<string, unknown>;
    const version = data['schemaVersion'];
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
      return fail('세이브 파일 형식이 아닙니다');
    }
    if (version > SAVE_SCHEMA_VERSION) return fail('더 새 버전 게임의 세이브입니다');
    for (let v = version; v < SAVE_SCHEMA_VERSION; v++) {
      if (!Object.hasOwn(migrations, v)) return fail('이 세이브 버전은 변환할 수 없습니다');
      data = (migrations[v] as Migration)(data);
    }
    const parsed = saveSchema.safeParse(data);
    if (!parsed.success) {
      const path = parsed.error.issues[0]?.path.join('.') ?? '';
      return fail(`세이브 내용이 올바르지 않습니다: ${path === '' ? '(최상위)' : path}`);
    }
    return { ok: true, save: parsed.data, migratedFrom: version < SAVE_SCHEMA_VERSION ? version : null };
  } catch {
    return fail('세이브 파일 형식이 아닙니다');
  }
}

export function backupReminderDue(save: SaveData, now: Date): boolean {
  const base = Date.parse(save.settings.lastExportAt ?? save.createdAt);
  return now.getTime() - base >= BACKUP_REMINDER_DAYS * 24 * 3600 * 1000;
}
