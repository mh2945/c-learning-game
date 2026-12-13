import { z } from 'zod';

/** The letters every id in a book begins with: `c` for c01, `cpp` for cpp01-lesson-first. */
export const bookIdSchema = z.string().regex(/^[a-z]+$/, '권 ID 형식이 올바르지 않습니다');

export const chapterIdSchema = z.string().regex(/^[a-z]+\d{2}$/, '챕터 ID 형식이 올바르지 않습니다');
export const conceptIdSchema = z
  .string()
  .regex(/^[a-z]+\d{2}\.[a-z0-9-]+$/, '개념 ID 형식이 올바르지 않습니다');
export const templateIdSchema = z
  .string()
  .regex(/^[a-z]+\d{2}-q-[a-z0-9-]+$/, '템플릿 ID 형식이 올바르지 않습니다');
export const missionIdSchema = z
  .string()
  .regex(/^[a-z]+\d{2}-m-[a-z0-9-]+$/, '미션 ID 형식이 올바르지 않습니다');
export const bossIdSchema = z.string().regex(/^[a-z]+\d{2}-boss$/, '보스 ID 형식이 올바르지 않습니다');
export const nodeIdSchema = z
  .string()
  .regex(/^[a-z]+\d{2}-[a-z0-9-]+$/, '노드 ID 형식이 올바르지 않습니다');

export const FACTION_IDS = ['mudang', 'sorim', 'magyo'] as const;
export const factionIdSchema = z.enum(FACTION_IDS);

export type FactionId = z.infer<typeof factionIdSchema>;
export type BookId = z.infer<typeof bookIdSchema>;
export type ChapterId = z.infer<typeof chapterIdSchema>;
export type ConceptId = z.infer<typeof conceptIdSchema>;
export type TemplateId = z.infer<typeof templateIdSchema>;
export type MissionId = z.infer<typeof missionIdSchema>;
export type BossId = z.infer<typeof bossIdSchema>;
export type NodeId = z.infer<typeof nodeIdSchema>;

/** The book an id of any kind belongs to. */
export const bookIdOf = (id: string): BookId => /^[a-z]*/.exec(id)?.[0] ?? '';
