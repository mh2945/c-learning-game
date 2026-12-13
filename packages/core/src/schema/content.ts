import { z } from 'zod';
import {
  bookIdOf,
  bookIdSchema,
  bossIdSchema,
  chapterIdSchema,
  conceptIdSchema,
  factionIdSchema,
  missionIdSchema,
  nodeIdSchema,
  templateIdSchema,
} from './ids.ts';
import { numberValue, tokenize } from '../c-text.ts';
import { RUN_LIMITS, testShape } from './run.ts';

// Mission tests are sent to the runner as-is, so they share its wire limits.
export const testCaseSchema = z.object({ ...testShape, visible: z.boolean().default(false) });
export type TestCase = z.infer<typeof testCaseSchema>;

const tokensSchema = z.string().refine((s) => tokenize(s).length > 0, { error: '코드로 읽을 토큰이 없습니다' });
/** Tokens the code must use; a list inside the list needs one of its entries. */
const usesSchema = z.array(z.union([tokensSchema, z.array(tokensSchema).min(2)])).min(1);
const isNumber = (s: string): boolean => {
  const [token, ...rest] = tokenize(s);
  return token?.kind === 'number' && rest.length === 0 && Number.isFinite(numberValue(token.text));
};

/**
 * Something the prompt asks of the code itself, for what its output cannot show (a mission without input
 * prints the same text every time). The code keeps the rule when every check in it holds (`unmetRules`).
 */
export const sourceRuleSchema = z
  .strictObject({
    /** Shown to the learner; `code` between backticks is drawn as code. */
    text: z.string().min(1),
    /** The file the other checks read, in a program of several files; left out, they read all of its C. */
    in: z.string().min(1).optional(),
    uses: usesSchema.optional(),
    /** Conversions a string must hold, such as `%x` or `%.2f`. */
    format: z.array(z.string().regex(/^%(?:\.\d+)?[a-zA-Z]$/, { error: "format은 '%x'나 '%.2f' 꼴이어야 합니다" })).min(1).optional(),
    /** Values no string may hold as text. */
    notInText: z.array(z.string().min(1)).min(1).optional(),
    /** Numbers the code may not write, in any notation. */
    notAsNumber: z.array(z.string().refine(isNumber, { error: 'notAsNumber에는 부호 없는 C 정수나 실수를 적습니다' })).min(1).optional(),
    /** Every test's run gives back all the memory it was given. Read off the runs, not the code (`judgeMission`). */
    freesAll: z.literal(true).optional(),
  })
  .refine((r) => Object.entries(r).some(([key, check]) => key !== 'text' && key !== 'in' && check !== undefined), {
    error: '조건에는 uses, format, notInText, notAsNumber, freesAll 가운데 하나 이상이 필요합니다',
  });
export type SourceRule = z.infer<typeof sourceRuleSchema>;

export const missionSchema = z
  .object({
    id: missionIdSchema,
    concepts: z.array(conceptIdSchema).min(1),
    title: z.string(),
    prompt: z.string(),
    starter: z.string().max(RUN_LIMITS.codeMaxChars),
    hints: z.array(z.string()),
    tests: z.array(testCaseSchema).min(1).max(RUN_LIMITS.maxTests),
    rules: z.array(sourceRuleSchema).default([]),
  })
  .superRefine((m, ctx) => {
    if (!m.tests.some((t) => t.visible)) {
      ctx.addIssue({
        code: 'custom',
        path: ['tests'],
        message: '공개 테스트가 최소 1개 필요합니다',
      });
    }
  });
export type Mission = z.infer<typeof missionSchema>;

const quizBase = { prompt: z.string(), explain: z.string() };
const optionsSchema = z
  .array(z.string())
  .min(2)
  .max(6)
  .refine((options) => new Set(options).size === options.length, { error: '보기는 모두 서로 달라야 합니다' });

export const quizVariantSchema = z
  .discriminatedUnion('type', [
    z.object({
      type: z.literal('mcq'),
      ...quizBase,
      code: z.string().optional(),
      options: optionsSchema,
      answer: z.number().int().min(0),
    }),
    z.object({
      type: z.literal('predict-output'),
      ...quizBase,
      code: z.string(),
      expected: z.string(),
    }),
    z.object({
      type: z.literal('fill-blank'),
      ...quizBase,
      code: z.string(),
      options: optionsSchema,
      answer: z.number().int().min(0),
    }),
    z.object({
      type: z.literal('find-bug'),
      ...quizBase,
      code: z.string(),
      bugLine: z.number().int().min(1),
      fixed: z.string(),
    }),
  ])
  .superRefine((v, ctx) => {
    if ((v.type === 'mcq' || v.type === 'fill-blank') && v.answer >= v.options.length) {
      ctx.addIssue({ code: 'custom', path: ['answer'], message: '정답 인덱스가 보기 범위를 벗어났습니다' });
    }
    if (v.type === 'fill-blank' && v.code.split('____').length - 1 !== 1) {
      ctx.addIssue({ code: 'custom', path: ['code'], message: "코드에 '____'가 정확히 1번 있어야 합니다" });
    }
    if (v.type === 'find-bug' && v.bugLine > v.code.replace(/\n+$/, '').split('\n').length) {
      ctx.addIssue({ code: 'custom', path: ['bugLine'], message: '버그 줄 번호가 코드 줄 수를 벗어났습니다' });
    }
  });
export type QuizVariant = z.infer<typeof quizVariantSchema>;

export const quizTemplateSchema = z
  .object({
    id: templateIdSchema,
    type: z.enum(['mcq', 'predict-output', 'fill-blank', 'find-bug']),
    concepts: z.array(conceptIdSchema).min(1),
    source: z.url({ protocol: /^https$/, error: '출처(source)는 https:// URL이어야 합니다' }).optional(),
    variants: z.array(quizVariantSchema).min(1),
  })
  .superRefine((t, ctx) => {
    if (t.type === 'mcq' && t.source === undefined) {
      ctx.addIssue({ code: 'custom', path: ['source'], message: 'mcq 템플릿에는 출처(source)가 필요합니다' });
    }
    t.variants.forEach((v, i) => {
      if (v.type !== t.type) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', i, 'type'],
          message: '변형의 type이 템플릿 type과 일치해야 합니다',
        });
      }
    });
  });
export type QuizTemplate = z.infer<typeof quizTemplateSchema>;

const nodeBase = { id: nodeIdSchema, title: z.string(), requires: z.array(nodeIdSchema) };

export const nodeSchema = z.discriminatedUnion('kind', [
  z.object({ ...nodeBase, kind: z.literal('lesson'), body: z.string() }),
  z.object({
    ...nodeBase,
    kind: z.literal('quiz'),
    templateIds: z.array(templateIdSchema).min(1),
    setSize: z.union([z.literal(4), z.literal(5)]),
  }),
  z.object({ ...nodeBase, kind: z.literal('mission'), missionId: missionIdSchema }),
  z.object({ ...nodeBase, kind: z.literal('boss'), bossId: bossIdSchema }),
]);
export type MapNode = z.infer<typeof nodeSchema>;

export const prologueSceneSchema = z.object({
  for: z.union([z.literal('shared'), factionIdSchema]),
  speaker: z.string().min(1).optional(),
  text: z.string().min(1),
});
export type PrologueScene = z.infer<typeof prologueSceneSchema>;

export const historyEntrySchema = z.object({
  year: z.number().int(),
  fact: z.string().min(1),
  source: z.string().regex(/^https:\/\/\S+$/),
});
export type HistoryEntry = z.infer<typeof historyEntrySchema>;

/** The closing scroll after a chapter's boss: scenes like a prologue's, with no history after them. */
export const epilogueSchema = z.object({
  title: z.string().min(1),
  scenes: z.array(prologueSceneSchema).min(1),
});
export type Epilogue = z.infer<typeof epilogueSchema>;

export const prologueSchema = epilogueSchema.extend({ history: z.array(historyEntrySchema).min(1) });
export type Prologue = z.infer<typeof prologueSchema>;

export const chapterSchema = z.object({
  id: chapterIdSchema,
  order: z.number().int().nonnegative(),
  title: z.string(),
  concepts: z.array(z.object({ id: conceptIdSchema, name: z.string() })),
  nodes: z.array(nodeSchema),
  prologue: prologueSchema.optional(),
  epilogue: epilogueSchema.optional(),
});
export type Chapter = z.infer<typeof chapterSchema>;

export const bossSchema = z.object({
  id: bossIdSchema,
  name: z.string(),
  hp: z.number().int().positive(),
  attack: z.number().int().positive(),
  templateIds: z.array(templateIdSchema),
  finisherMissionId: missionIdSchema,
  reward: z.object({
    title: z.string().nullable(),
    cosmetic: z.string().nullable(),
    /** Earlier names of the title; a save holding one gets the current name on load. */
    titleAliases: z.array(z.string().min(1)).default([]),
  }),
});
export type Boss = z.infer<typeof bossSchema>;

/** One 비급서: a language, taught from its first chapter to its last. */
export const bookSchema = z.object({
  id: bookIdSchema,
  order: z.number().int().positive(),
  /** The language's name and 비급서. */
  title: z.string().min(1),
  /** The letters on its cover. */
  mark: z.string().min(1).max(4),
  /** The chapters whose bosses mark 소성 and 대성; null while the book is not written that far. */
  small: chapterIdSchema.nullable(),
  great: chapterIdSchema.nullable(),
  /** The books a learner is taken to know: better read first, though nothing is locked. */
  assumes: z.array(bookIdSchema).default([]),
});
export type Book = z.infer<typeof bookSchema>;

export const contentBundleSchema = z
  .object({
    formatVersion: z.literal(1),
    contentHash: z.string(),
    books: z.array(bookSchema).min(1),
    chapters: z.array(chapterSchema),
    templates: z.record(templateIdSchema, quizTemplateSchema),
    missions: z.record(missionIdSchema, missionSchema),
    bosses: z.record(bossIdSchema, bossSchema),
  })
  .superRefine((b, ctx) => {
    const issue = (path: (string | number)[], message: string): void => {
      ctx.addIssue({ code: 'custom', path, message });
    };
    const chapters = new Set(b.chapters.map((c) => c.id));
    b.books.forEach((book, i) => {
      const before = b.books.slice(0, i);
      if (before.some((other) => other.id === book.id)) issue(['books', i, 'id'], `권의 id가 겹칩니다: ${book.id}`);
      if (before.some((other) => other.order === book.order)) issue(['books', i, 'order'], `같은 order를 쓰는 권이 있습니다: ${book.order}`);
      for (const key of ['small', 'great'] as const) {
        const id = book[key];
        if (id !== null && (bookIdOf(id) !== book.id || !chapters.has(id))) issue(['books', i, key], `권 '${book.id}'의 장이 아닙니다: ${id}`);
      }
    });
    b.chapters.forEach((c, i) => {
      if (!b.books.some((book) => book.id === bookIdOf(c.id))) issue(['chapters', i, 'id'], `장 '${c.id}'의 권이 books에 없습니다`);
    });
    for (const recordName of ['templates', 'missions', 'bosses'] as const) {
      for (const [key, value] of Object.entries(b[recordName])) {
        if (key !== value.id) {
          ctx.addIssue({
            code: 'custom',
            path: [recordName, key, 'id'],
            message: `키와 id가 다릅니다: ${key} ≠ ${value.id}`,
          });
        }
      }
    }
  });
export type ContentBundle = z.infer<typeof contentBundleSchema>;

/** 번들 안의 끊어진 참조를 `"<참조하는 id> -> <없는 id>"` 형태로 반환한다. */
export function findMissingRefs(bundle: ContentBundle): string[] {
  const out: string[] = [];
  const concepts = new Set(bundle.chapters.flatMap((c) => c.concepts.map((k) => k.id)));
  const check = (from: string, to: string, exists: boolean): void => {
    if (!exists) out.push(`${from} -> ${to}`);
  };
  const has = (rec: Record<string, unknown>, key: string): boolean =>
    Object.prototype.hasOwnProperty.call(rec, key);

  for (const ch of bundle.chapters) {
    for (const n of ch.nodes) {
      if (n.kind === 'quiz') {
        for (const t of n.templateIds) check(n.id, t, has(bundle.templates, t));
      } else if (n.kind === 'mission') {
        check(n.id, n.missionId, has(bundle.missions, n.missionId));
      } else if (n.kind === 'boss') {
        check(n.id, n.bossId, has(bundle.bosses, n.bossId));
      }
    }
  }
  for (const b of Object.values(bundle.bosses)) {
    for (const t of b.templateIds) check(b.id, t, has(bundle.templates, t));
    check(b.id, b.finisherMissionId, has(bundle.missions, b.finisherMissionId));
  }
  for (const t of Object.values(bundle.templates)) {
    for (const c of t.concepts) check(t.id, c, concepts.has(c));
  }
  for (const m of Object.values(bundle.missions)) {
    for (const c of m.concepts) check(m.id, c, concepts.has(c));
  }
  return out;
}
