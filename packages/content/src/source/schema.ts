import { z } from 'zod';
import {
  RUN_LIMITS,
  bookIdSchema,
  bookSchema,
  bossIdSchema,
  chapterIdSchema,
  conceptIdSchema,
  factionIdSchema,
  missionIdSchema,
  nodeIdSchema,
  sourceRuleSchema,
  templateIdSchema,
  testShape,
  type TestCase,
} from '@clg/core';

export const MIN_CODE_VARIANTS = 6;
export const MAX_CODE_VARIANTS = 12;
export const MIN_MCQ_VARIANTS = 2;
export const MAX_HINTS = 3;
/** 자리표시자 `{{output}}`·`{{input}}`이 쓰는 이름이라 매개변수 이름으로 쓸 수 없다. */
export const RESERVED_PARAMS = ['output', 'input'] as const;

const code = z.string().max(RUN_LIMITS.codeMaxChars);
const conceptIds = z.array(conceptIdSchema).min(1);

const optionsSchema = z
  .array(z.string())
  .min(2)
  .max(6)
  .refine((options) => new Set(options).size === options.length, { error: '보기는 모두 서로 달라야 합니다' });

export const paramSpecSchema = z.union([
  z
    .strictObject({ int: z.tuple([z.number().int(), z.number().int()]) })
    .refine((p) => p.int[0] <= p.int[1], { error: 'int 범위는 최솟값이 최댓값 이하여야 합니다' }),
  z.strictObject({
    pick: z.array(z.union([z.string(), z.number()])).min(2, { error: 'pick은 2개 이상이어야 합니다' }),
  }),
]);
export type ParamSpec = z.infer<typeof paramSpecSchema>;

const paramsSchema = z
  .record(
    z.string().regex(/^[a-z][a-z0-9_]*$/, { error: '매개변수 이름 형식이 올바르지 않습니다' }),
    paramSpecSchema,
  )
  .refine((p) => Object.keys(p).length >= 1, { error: '매개변수가 최소 1개 필요합니다' })
  .superRefine((p, ctx) => {
    for (const name of RESERVED_PARAMS) {
      if (Object.hasOwn(p, name)) {
        ctx.addIssue({ code: 'custom', path: [name], message: `매개변수 이름 '${name}'은 예약되어 있어 쓸 수 없습니다` });
      }
    }
  });

const codeTemplateFields = {
  id: templateIdSchema,
  concepts: conceptIds,
  prompt: z.string(),
  explain: z.string(),
  template: code,
  /** 변형의 모든 실행에 넣는 입력. 자리표시자를 쓸 수 있고, prompt의 `{{input}}`으로 학습자에게 보인다. */
  stdin: z.string().optional(),
  params: paramsSchema,
  constraints: z.array(z.string().max(200)).default([]),
  variants: z
    .number()
    .int()
    .min(MIN_CODE_VARIANTS, { error: `변형은 최소 ${MIN_CODE_VARIANTS}개여야 합니다` })
    .max(MAX_CODE_VARIANTS, { error: `변형은 최대 ${MAX_CODE_VARIANTS}개여야 합니다` }),
};

/**
 * What the code shown in an mcq variant does when it is run. The check runs it and compares:
 * - `output`: it runs cleanly and the answer option states exactly what it prints, one inline code span per line
 *   (an option with no span is the output as it is);
 * - `runs`: it runs cleanly; the question is about something else;
 * - `compile-error`: it does not compile;
 * - `undefined`: it compiles, and its behaviour is undefined;
 * - `leak`: it runs cleanly but never gives back some of the memory it was given (no other code may do that).
 */
export const MCQ_EXPECTATIONS = ['output', 'runs', 'compile-error', 'undefined', 'leak'] as const;
export type McqExpectation = (typeof MCQ_EXPECTATIONS)[number];

const mcqVariantSchema = z
  .strictObject({
    prompt: z.string(),
    explain: z.string(),
    code: code.optional(),
    expect: z.enum(MCQ_EXPECTATIONS).optional(),
    /** Input for the check's run. The learner sees it only if the prompt states it. */
    stdin: z.string().max(RUN_LIMITS.stdinMaxChars).optional(),
    /** The code is right but draws a compiler warning, which is what the question is about. */
    warns: z.literal(true).optional(),
    options: optionsSchema,
    answer: z.number().int().min(0),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string): void => {
      ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (v.answer >= v.options.length) issue('answer', '정답 인덱스가 보기 범위를 벗어났습니다');
    if (v.code !== undefined && v.expect === undefined) {
      issue('expect', `코드가 있는 변형에는 그 코드가 어떻게 되는지 expect에 적어야 합니다(${MCQ_EXPECTATIONS.join(', ')})`);
    }
    for (const field of ['expect', 'stdin', 'warns'] as const) {
      if (v.code === undefined && v[field] !== undefined) issue(field, `코드가 없는 변형에는 ${field} 항목을 쓸 수 없습니다`);
    }
    if (v.warns === true && v.expect !== 'output' && v.expect !== 'runs') {
      issue('warns', 'warns는 expect가 output이나 runs일 때만 쓸 수 있습니다');
    }
  });

export const templateSourceSchema = z
  .discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('mcq'),
      id: templateIdSchema,
      concepts: conceptIds,
      source: z.url({ protocol: /^https$/, error: '출처(source)는 https:// URL이어야 합니다' }),
      variants: z
        .array(mcqVariantSchema)
        .min(MIN_MCQ_VARIANTS, { error: `변형은 최소 ${MIN_MCQ_VARIANTS}개여야 합니다` }),
    }),
    z.strictObject({ type: z.literal('predict-output'), ...codeTemplateFields }),
    z.strictObject({
      type: z.literal('fill-blank'),
      ...codeTemplateFields,
      options: optionsSchema,
      answer: z.number().int().min(0),
    }),
    z.strictObject({ type: z.literal('find-bug'), ...codeTemplateFields, fixed: code }),
  ])
  .superRefine((t, ctx) => {
    if (t.type !== 'fill-blank') return;
    if (t.template.split('____').length - 1 !== 1) {
      ctx.addIssue({ code: 'custom', path: ['template'], message: "template에 '____'가 정확히 1번 있어야 합니다" });
    }
    if (t.answer >= t.options.length) {
      ctx.addIssue({ code: 'custom', path: ['answer'], message: '정답 인덱스가 보기 범위를 벗어났습니다' });
    }
  });
export type TemplateSource = z.infer<typeof templateSourceSchema>;

const testSourceSchema = z.strictObject({ ...testShape, visible: z.boolean().default(false) });

/** Whether any test gives input: text to read, arguments or files. Without it the program prints the same text every time. */
export function readsInput(tests: readonly Pick<TestCase, 'stdin' | 'args' | 'files'>[]): boolean {
  return tests.some((t) => t.stdin !== '' || t.args !== undefined || t.files !== undefined);
}

export const missionSourceSchema = z
  .strictObject({
    id: missionIdSchema,
    concepts: conceptIds,
    title: z.string(),
    prompt: z.string(),
    // Blank code would be empty once load.ts strips its trailing newlines, and the runner rejects empty code.
    starter: code.regex(/\S/, { error: '시작 코드가 비어 있습니다' }),
    /** The starter is meant not to compile: mending it is the mission. */
    starterBroken: z.literal(true).optional(),
    solution: code.regex(/\S/, { error: '모범답안이 비어 있습니다' }),
    hints: z
      .array(z.string())
      .min(1, { error: '힌트가 최소 1개 필요합니다' })
      .max(MAX_HINTS, { error: `힌트는 최대 ${MAX_HINTS}개입니다` }),
    tests: z.array(testSourceSchema).min(1).max(RUN_LIMITS.maxTests),
    rules: z.array(sourceRuleSchema).optional(),
  })
  .superRefine((m, ctx) => {
    if (!m.tests.some((t) => t.visible)) {
      ctx.addIssue({ code: 'custom', path: ['tests'], message: '공개 테스트가 최소 1개 필요합니다' });
    }
    if (m.rules === undefined && !readsInput(m.tests)) {
      ctx.addIssue({
        code: 'custom',
        path: ['rules'],
        message:
          '입력이 없는 미션은 기대 출력을 그대로 찍어도 통과합니다. rules에 지킬 조건을 적으십시오(정해진 글을 찍는 것이 공부라면 rules: [])',
      });
    }
  })
  .transform((m) => ({ ...m, rules: m.rules ?? [] }));
export type MissionSource = z.infer<typeof missionSourceSchema>;

export const bossSourceSchema = z.strictObject({
  id: bossIdSchema,
  name: z.string(),
  hp: z.number().int().positive(),
  attack: z.number().int().positive(),
  templateIds: z.array(templateIdSchema),
  finisherMissionId: missionIdSchema,
  reward: z.strictObject({
    title: z.string().nullable(),
    cosmetic: z.string().nullable(),
    titleAliases: z.array(z.string().min(1)).default([]),
  }),
});
export type BossSource = z.infer<typeof bossSourceSchema>;

const nodeBase = { id: nodeIdSchema, title: z.string(), requires: z.array(nodeIdSchema) };

const nodeSourceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...nodeBase,
    kind: z.literal('lesson'),
    file: z.string().regex(/^lessons\/[a-z0-9-]+\.md$/, { error: 'file은 lessons/<이름>.md 형식이어야 합니다' }),
  }),
  z.strictObject({
    ...nodeBase,
    kind: z.literal('quiz'),
    templateIds: z.array(templateIdSchema).min(1),
    setSize: z.union([z.literal(4), z.literal(5)]),
  }),
  z.strictObject({ ...nodeBase, kind: z.literal('mission'), missionId: missionIdSchema }),
  z.strictObject({ ...nodeBase, kind: z.literal('boss'), bossId: bossIdSchema }),
]);
export type NodeSource = z.infer<typeof nodeSourceSchema>;

/** book.yaml: one 비급서. */
export const bookSourceSchema = z.strictObject({
  ...bookSchema.shape,
  /** Source-only: the books a learner is taken to know, whose syntax this one may use (verify/syntax.ts). */
  assumes: z.array(bookIdSchema).default([]),
});

export const chapterSourceSchema = z.strictObject({
  id: chapterIdSchema,
  order: z.number().int().nonnegative(),
  title: z.string(),
  draft: z.boolean().default(false),
  /** Source-only: the C this chapter teaches first (verify/syntax.ts), such as `while`, `%lf` or `->`. */
  syntax: z.array(z.string()).default([]),
  concepts: z.array(z.strictObject({ id: conceptIdSchema, name: z.string() })).min(1),
  nodes: z.array(nodeSourceSchema).min(1),
});
export type ChapterSource = z.infer<typeof chapterSourceSchema>;

export { nodeSourceSchema };

/** epilogue.yaml: the closing scroll after the chapter's boss. */
export const epilogueSourceSchema = z.strictObject({
  /** Source-only: the loader checks it against the directory's chapter and drops it from the bundle. */
  chapter: chapterIdSchema,
  title: z.string().min(1),
  scenes: z
    .array(
      z.strictObject({
        for: z.union([z.literal('shared'), factionIdSchema]),
        speaker: z.string().min(1).optional(),
        text: z.string().min(1),
      }),
    )
    .min(1),
});
export type EpilogueSource = z.infer<typeof epilogueSourceSchema>;

export const prologueSourceSchema = epilogueSourceSchema.extend({
  history: z
    .array(
      z.strictObject({
        year: z.number().int(),
        fact: z.string().min(1),
        source: z.string().regex(/^https:\/\/\S+$/, { error: '출처(source)는 https:// URL이어야 합니다' }),
      }),
    )
    .min(1),
});
export type PrologueSource = z.infer<typeof prologueSourceSchema>;
