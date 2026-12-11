import { z } from 'zod';
import { chapterIdSchema, conceptIdSchema, factionIdSchema, missionIdSchema, nodeIdSchema, templateIdSchema } from '../schema/ids.ts';
import type { ReviewCard } from '../review/leitner.ts';
import type { StreakState } from '../review/streak.ts';
import type { QuizHistory } from '../quiz.ts';

export const SAVE_SCHEMA_VERSION = 2;
export const MAX_SAVE_CHARS = 1_000_000;
export const BACKUP_REMINDER_DAYS = 7;

const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const countSchema = z.number().int().min(0);
const isoSchema = z.iso.datetime();

const boxSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

const reviewCardSchema = z.object({
  templateId: templateIdSchema,
  box: boxSchema,
  due: localDateSchema,
});

const streakSchema = z.object({
  count: countSchema,
  best: countSchema,
  lastCompleted: localDateSchema.nullable(),
  shields: z.union([z.literal(0), z.literal(1)]),
});

const quizHistorySchema = z.object({
  seen: z.record(templateIdSchema, z.array(z.number().int())),
  last: z.record(templateIdSchema, z.number().int()),
});

const NAME_MAX_CODE_POINTS = 20;

/** Trimmed, then 1..20 Unicode code points (an emoji counts once, not as two UTF-16 units). */
export const playerNameSchema = z
  .string({ error: '이름은 문자열이어야 합니다' })
  .trim()
  .refine((s) => s.length > 0, { error: '이름을 입력하십시오' })
  .refine((s) => [...s].length <= NAME_MAX_CODE_POINTS, {
    error: `이름은 ${NAME_MAX_CODE_POINTS}자 이하여야 합니다`,
  });

// Key order here must match the object literal built by newSave (round-trip compares JSON text).
export const saveSchema = z.object({
  schemaVersion: z.literal(SAVE_SCHEMA_VERSION),
  player: z.object({
    name: playerNameSchema,
    faction: factionIdSchema.nullable(),
    totalXp: countSchema,
    equippedTitle: z.string().nullable(),
    titles: z.array(z.string()),
    cosmetics: z.array(z.string()),
  }),
  progress: z.object({
    completedNodes: z.array(nodeIdSchema),
    mastery: z.record(conceptIdSchema, z.number().min(0).max(100)),
    quizHistory: quizHistorySchema,
    missionHints: z.record(missionIdSchema, countSchema),
    cleanMissions: z.array(missionIdSchema),
    seenPrologues: z.array(chapterIdSchema),
  }),
  review: z.object({
    cards: z.record(templateIdSchema, reviewCardSchema),
    streak: streakSchema,
    quest: z
      .object({
        date: localDateSchema,
        templateIds: z.array(templateIdSchema),
        answered: z.array(templateIdSchema),
      })
      .nullable(),
  }),
  settings: z.object({
    reducedMotion: z.enum(['system', 'on', 'off']),
    lastExportAt: isoSchema.nullable(),
  }),
  createdAt: isoSchema,
  updatedAt: isoSchema,
});

export type SaveData = z.infer<typeof saveSchema>;

// Compile-time guards: schema drift away from the domain interfaces breaks typecheck.
type Assert<T extends true> = T;
type _SchemaMatchesDomain = [
  Assert<SaveData['review']['cards'][string] extends ReviewCard ? true : false>,
  Assert<SaveData['review']['streak'] extends StreakState ? true : false>,
  Assert<SaveData['progress']['quizHistory'] extends QuizHistory ? true : false>,
];
