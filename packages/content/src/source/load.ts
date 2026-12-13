import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { z } from 'zod';
import type { BossId, Chapter, MapNode, MissionId, NodeId, TemplateId } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import {
  bossSourceSchema,
  chapterSourceSchema,
  missionSourceSchema,
  epilogueSourceSchema,
  prologueSourceSchema,
  templateSourceSchema,
} from './schema.ts';
import type { BossSource, MissionSource, TemplateSource } from './schema.ts';
import { normalizeNewlines, stripTrailingNewlines } from './text.ts';

export interface Located<T> {
  /** chaptersDir 기준 상대 경로. 구분자는 `/`다. */
  file: string;
  value: T;
}

export interface LoadedChapter {
  file: string;
  draft: boolean;
  /** 이 장에서 처음 가르치는 문법(chapter.yaml의 syntax). */
  syntax: string[];
  chapter: Chapter;
  /** chaptersDir 기준 상대 경로. 서막이 없으면 null이다. */
  prologueFile: string | null;
  epilogueFile: string | null;
  lessonFiles: Record<NodeId, string>;
}

export interface LoadedContent {
  /** order 순 */
  chapters: LoadedChapter[];
  templates: Record<TemplateId, Located<TemplateSource>>;
  missions: Record<MissionId, Located<MissionSource>>;
  bosses: Record<BossId, Located<BossSource>>;
}

const DIR_PATTERN = /^(\d{2})-[a-z0-9-]+$/;

function listEntries(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
}

/** 파일 하나를 읽어 YAML로 파싱하고 스키마로 검증한다. 실패하면 이슈를 쌓고 undefined를 돌려준다. */
function readYaml<S extends z.ZodType>(
  absPath: string,
  file: string,
  schema: S,
  issues: ContentIssue[],
): z.output<S> | undefined {
  let data: unknown;
  try {
    data = parse(normalizeNewlines(readFileSync(absPath, 'utf8')), { prettyErrors: true });
  } catch (e) {
    const line = (e as { linePos?: Array<{ line: number }> }).linePos?.[0]?.line ?? 1;
    const message = e instanceof Error ? e.message.split('\n')[0] : String(e);
    issues.push({ level: 'error', where: `${file}:${line}`, message: `YAML 문법 오류입니다: ${message}` });
    return undefined;
  }
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    const path = issue.path.join('.');
    issues.push({ level: 'error', where: path === '' ? file : `${file} ${path}`, message: issue.message });
  }
  return undefined;
}

function stripTemplate(t: TemplateSource): TemplateSource {
  if (t.type === 'mcq') {
    return {
      ...t,
      variants: t.variants.map((v) => (v.code === undefined ? v : { ...v, code: stripTrailingNewlines(v.code) })),
    };
  }
  if (t.type === 'find-bug') {
    return { ...t, template: stripTrailingNewlines(t.template), fixed: stripTrailingNewlines(t.fixed) };
  }
  return { ...t, template: stripTrailingNewlines(t.template) };
}

function stripMission(m: MissionSource): MissionSource {
  return { ...m, starter: stripTrailingNewlines(m.starter), solution: stripTrailingNewlines(m.solution) };
}

export function loadContent(chaptersDir: string): { content: LoadedContent; issues: ContentIssue[] } {
  const content: LoadedContent = { chapters: [], templates: {}, missions: {}, bosses: {} };
  const issues: ContentIssue[] = [];
  const error = (where: string, message: string): void => {
    issues.push({ level: 'error', where, message });
  };

  if (!existsSync(chaptersDir) || !statSync(chaptersDir).isDirectory()) {
    error(chaptersDir, '챕터 디렉터리를 찾을 수 없습니다');
    return { content, issues };
  }

  const seenIds = new Map<string, string>();
  const seenOrders = new Map<number, string>();

  const addRecord = <T extends { id: string }>(
    record: Record<string, Located<T>>,
    file: string,
    value: T,
  ): void => {
    const prev = record[value.id];
    if (prev !== undefined) {
      error(file, `id가 ${prev.file}와 겹칩니다: ${value.id}`);
      return;
    }
    record[value.id] = { file, value };
  };

  for (const dirName of listEntries(chaptersDir)) {
    const dirAbs = join(chaptersDir, dirName);
    if (!statSync(dirAbs).isDirectory()) continue;
    const match = DIR_PATTERN.exec(dirName);
    if (match === null) {
      error(dirName, '챕터 디렉터리 이름은 <두 자리 번호>-<이름> 형식이어야 합니다');
      continue;
    }
    const dirNumber = Number(match[1]);

    // chapter.yaml
    const chapterFile = `${dirName}/chapter.yaml`;
    const chapterAbs = join(dirAbs, 'chapter.yaml');
    let source: z.output<typeof chapterSourceSchema> | undefined;
    if (existsSync(chapterAbs)) {
      source = readYaml(chapterAbs, chapterFile, chapterSourceSchema, issues);
    } else {
      error(chapterFile, 'chapter.yaml이 없습니다');
    }
    const chapterId = source?.id;

    const checkPrefix = (file: string, id: string, prefix: string): void => {
      if (chapterId !== undefined && !id.startsWith(prefix)) {
        error(file, `id '${id}'는 '${prefix}'로 시작해야 합니다`);
      }
    };

    // quizzes / missions
    for (const sub of ['quizzes', 'missions'] as const) {
      const subAbs = join(dirAbs, sub);
      if (!existsSync(subAbs)) continue;
      for (const name of listEntries(subAbs)) {
        const file = `${dirName}/${sub}/${name}`;
        if (!name.endsWith('.yaml')) {
          error(file, '파일 확장자는 .yaml이어야 합니다');
          continue;
        }
        const stem = name.slice(0, -'.yaml'.length);
        if (sub === 'quizzes') {
          const raw = readYaml(join(subAbs, name), file, templateSourceSchema, issues);
          if (raw === undefined) continue;
          if (raw.id !== stem) error(file, `파일 이름과 id가 다릅니다: ${stem} ≠ ${raw.id}`);
          checkPrefix(file, raw.id, `${chapterId}-`);
          addRecord(content.templates, file, stripTemplate(raw));
        } else {
          const raw = readYaml(join(subAbs, name), file, missionSourceSchema, issues);
          if (raw === undefined) continue;
          if (raw.id !== stem) error(file, `파일 이름과 id가 다릅니다: ${stem} ≠ ${raw.id}`);
          checkPrefix(file, raw.id, `${chapterId}-`);
          addRecord(content.missions, file, stripMission(raw));
        }
      }
    }

    // boss.yaml
    const bossAbs = join(dirAbs, 'boss.yaml');
    if (existsSync(bossAbs)) {
      const file = `${dirName}/boss.yaml`;
      const boss = readYaml(bossAbs, file, bossSourceSchema, issues);
      if (boss !== undefined) {
        if (chapterId !== undefined && boss.id !== `${chapterId}-boss`) {
          error(file, `보스 id는 '${chapterId}-boss'여야 합니다: ${boss.id}`);
        }
        addRecord(content.bosses, file, boss);
      }
    }

    // prologue.yaml
    const prologueAbs = join(dirAbs, 'prologue.yaml');
    const prologueFile = existsSync(prologueAbs) ? `${dirName}/prologue.yaml` : null;
    let prologue: Chapter['prologue'];
    if (prologueFile !== null) {
      const raw = readYaml(prologueAbs, prologueFile, prologueSourceSchema, issues);
      if (raw !== undefined) {
        if (chapterId !== undefined && raw.chapter !== chapterId) {
          error(prologueFile, `서막의 chapter는 '${chapterId}'여야 합니다: ${raw.chapter}`);
        } else {
          const { chapter: _chapter, ...rest } = raw;
          prologue = rest;
        }
      }
    }

    // epilogue.yaml
    const epilogueAbs = join(dirAbs, 'epilogue.yaml');
    const epilogueFile = existsSync(epilogueAbs) ? `${dirName}/epilogue.yaml` : null;
    let epilogue: Chapter['epilogue'];
    if (epilogueFile !== null) {
      const raw = readYaml(epilogueAbs, epilogueFile, epilogueSourceSchema, issues);
      if (raw !== undefined) {
        if (chapterId !== undefined && raw.chapter !== chapterId) {
          error(epilogueFile, `맺음말의 chapter는 '${chapterId}'여야 합니다: ${raw.chapter}`);
        } else {
          const { chapter: _chapter, ...rest } = raw;
          epilogue = rest;
        }
      }
    }

    if (source === undefined) continue;

    // chapter-level checks; a rejected chapter is dropped from `chapters`.
    let rejected = false;
    const reject = (message: string): void => {
      error(chapterFile, message);
      rejected = true;
    };
    if (dirNumber !== source.order) {
      reject(`디렉터리 번호(${dirNumber})와 order(${source.order})가 다릅니다`);
    }
    const idOwner = seenIds.get(source.id);
    if (idOwner !== undefined) reject(`챕터 id '${source.id}'가 ${idOwner}와 겹칩니다`);
    const orderOwner = seenOrders.get(source.order);
    if (orderOwner !== undefined) reject(`같은 order를 ${orderOwner}에서도 씁니다: ${source.order}`);
    if (!seenIds.has(source.id)) seenIds.set(source.id, chapterFile);
    if (!seenOrders.has(source.order)) seenOrders.set(source.order, chapterFile);

    const seenConcepts = new Set<string>();
    source.concepts.forEach((concept, i) => {
      const where = `${chapterFile} concepts.${i}.id`;
      if (!concept.id.startsWith(`${source.id}.`)) {
        error(where, `개념 id '${concept.id}'는 '${source.id}.'로 시작해야 합니다`);
      }
      if (seenConcepts.has(concept.id)) error(where, `개념 id가 중복됩니다: ${concept.id}`);
      seenConcepts.add(concept.id);
    });

    // nodes and lessons
    const lessonFiles: Record<NodeId, string> = {};
    const usedLessons = new Set<string>();
    const nodes: MapNode[] = source.nodes.map((node, i) => {
      if (!node.id.startsWith(`${source.id}-`)) {
        error(`${chapterFile} nodes.${i}.id`, `노드 id '${node.id}'는 '${source.id}-'로 시작해야 합니다`);
      }
      if (node.kind !== 'lesson') return node;
      const { file: rel, ...rest } = node;
      usedLessons.add(rel);
      const lessonFile = `${dirName}/${rel}`;
      lessonFiles[node.id] = lessonFile;
      const abs = join(dirAbs, rel);
      let body = '';
      if (existsSync(abs)) {
        body = normalizeNewlines(readFileSync(abs, 'utf8'));
      } else {
        error(`${chapterFile} nodes.${i}.file`, `레슨 파일을 찾을 수 없습니다: ${lessonFile}`);
      }
      return { ...rest, body };
    });

    const lessonsAbs = join(dirAbs, 'lessons');
    if (existsSync(lessonsAbs)) {
      for (const name of listEntries(lessonsAbs)) {
        if (!name.endsWith('.md') || usedLessons.has(`lessons/${name}`)) continue;
        issues.push({
          level: 'warning',
          where: `${dirName}/lessons/${name}`,
          message: '어느 노드도 이 레슨 파일을 가리키지 않습니다',
        });
      }
    }

    if (rejected) continue;
    const { draft, syntax, ...chapterRest } = source;
    content.chapters.push({
      file: chapterFile,
      draft,
      syntax,
      chapter: {
        ...chapterRest,
        nodes,
        ...(prologue === undefined ? {} : { prologue }),
        ...(epilogue === undefined ? {} : { epilogue }),
      },
      prologueFile,
      epilogueFile,
      lessonFiles,
    });
  }

  content.chapters.sort((a, b) => a.chapter.order - b.chapter.order);
  return { content, issues };
}
