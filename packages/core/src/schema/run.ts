import { z } from 'zod';
import { LANGUAGES } from '../files.ts';
import { COMPARE_MODES, type CompareMode } from '../grading.ts';

export const RUN_LIMITS = {
  codeMaxChars: 32_000,
  stdinMaxChars: 16_000,
  expectedMaxChars: 16_000,
  maxTests: 20,
  // What a program is started with: the words after its name, and the text files it finds.
  maxArgs: 8,
  argMaxChars: 100,
  maxFiles: 4,
  fileMaxChars: 16_000,
  // Response side: the runner stops a program at 64 KiB of output (decoded text has at most as many
  // characters as bytes) and caps compiler diagnostics before they leave its worker.
  outputMaxChars: 65_536,
  maxDiagnostics: 100,
  diagnosticMaxChars: 500,
} as const;

export const OPT_LEVELS = ['O0', 'O2', 'trap'] as const;
export type OptLevel = (typeof OPT_LEVELS)[number];

export const compareModeSchema = z.enum(COMPARE_MODES);

// Compile-time guard: the wire schema and the grading modes must stay the same set.
type Assert<T extends true> = T;
type _CompareModeInSync = Assert<
  [z.infer<typeof compareModeSchema>] extends [CompareMode]
    ? [CompareMode] extends [z.infer<typeof compareModeSchema>]
      ? true
      : false
    : false
>;

/** The words after the program's name, as `argv` shows them from `argv[1]` on. */
export const argsSchema = z
  .array(z.string().max(RUN_LIMITS.argMaxChars).refine((arg) => !arg.includes('\0'), { error: '인자에 널 문자를 넣을 수 없습니다' }))
  .max(RUN_LIMITS.maxArgs);
// An extension is required, so no name can be one that objects have from the start (`constructor`).
const fileNameSchema = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,20}\.[a-z0-9]{1,4}$/, {
  error: "파일 이름은 'roster.txt'처럼 영문 소문자와 숫자로 적어야 합니다",
});
/** Text files by name. */
export const textFilesSchema = z
  .record(fileNameSchema, z.string().max(RUN_LIMITS.fileMaxChars))
  .refine((files) => Object.keys(files).length >= 1 && Object.keys(files).length <= RUN_LIMITS.maxFiles, {
    error: `파일은 1개에서 ${RUN_LIMITS.maxFiles}개까지 적을 수 있습니다`,
  });

/** What one test starts the program with and asks of it. Keys of their own are left out when there is nothing to say. */
export const testShape = {
  stdin: z.string().max(RUN_LIMITS.stdinMaxChars).default(''),
  args: argsSchema.min(1).optional(),
  /** The files that are there when the program starts: these alone, not the texts beside the submitted code. */
  files: textFilesSchema.optional(),
  expected: z.string().max(RUN_LIMITS.expectedMaxChars),
  /** Files that must be there when it ends, compared in the same mode as the output. */
  leaves: textFilesSchema.optional(),
  mode: compareModeSchema.default('lenient'),
};
const runTestSchema = z.strictObject(testShape);

// strictObject: the runner is a security boundary, unknown keys are rejected.
export const runRequestSchema = z
  .strictObject({
    code: z.string().min(1).max(RUN_LIMITS.codeMaxChars),
    /** What it is written in. Omitted means C. */
    language: z.enum(LANGUAGES).optional(),
    tests: z.array(runTestSchema).max(RUN_LIMITS.maxTests).optional(),
    stdin: z.string().max(RUN_LIMITS.stdinMaxChars).optional(),
    // Left out: those the code names itself (argsOf). An empty list is none at all.
    args: argsSchema.optional(),
    // How to compile. Omitted means O0. O2 means `-O2 -Werror`; trap means -O2 with a stop on undefined behaviour.
    optLevel: z.enum(OPT_LEVELS).optional(),
  })
  .refine((r) => r.tests === undefined || (r.stdin === undefined && r.args === undefined), {
    message: 'tests와 함께 stdin이나 args를 보낼 수 없습니다',
  });
export type RunRequest = z.infer<typeof runRequestSchema>;

export const diagnosticSchema = z.object({
  /** Which file it is about; only for a program of several files (files.ts), and `line` counts within it. */
  file: z.string().max(RUN_LIMITS.diagnosticMaxChars).optional(),
  line: z.number().int(),
  column: z.number().int(),
  severity: z.enum(['error', 'warning', 'note']),
  message: z.string().max(RUN_LIMITS.diagnosticMaxChars),
  hint: z.string().max(RUN_LIMITS.diagnosticMaxChars).optional(),
});
export type Diagnostic = z.infer<typeof diagnosticSchema>;

/** A file the program made or changed. The name is the program's own, so it can hold anything. */
export const leftFileSchema = z.object({
  name: z.string().max(255),
  size: z.number().int().nonnegative(),
  /** What it says, when it is a text; else its first bytes in hexadecimal. */
  text: z.string().max(RUN_LIMITS.outputMaxChars).optional(),
  hex: z.string().optional(),
});
export type LeftFile = z.infer<typeof leftFileSchema>;

export const testRunResultSchema = z.object({
  passed: z.boolean().nullable(),
  stdout: z.string().max(RUN_LIMITS.outputMaxChars),
  stderr: z.string().max(RUN_LIMITS.outputMaxChars),
  exitCode: z.number().int().nullable(),
  outcome: z.enum(['ok', 'timeout', 'crash', 'output-limit']),
  crashReason: z.string().optional(),
  /** What the program never gave back (memory, open files), in words; only for a run that came to its end. */
  leak: z.string().optional(),
  /** Files it left new or changed; not there when it left none. */
  files: z.array(leftFileSchema).optional(),
  durationMs: z.number().nonnegative(),
});
export type TestRunResult = z.infer<typeof testRunResultSchema>;

export const runResponseSchema = z.object({
  compile: z.object({
    ok: z.boolean(),
    diagnostics: z.array(diagnosticSchema).max(RUN_LIMITS.maxDiagnostics),
    durationMs: z.number().nonnegative(),
  }),
  results: z.array(testRunResultSchema),
});
export type RunResponse = z.infer<typeof runResponseSchema>;

export const runnerHealthSchema = z.object({
  ok: z.boolean(),
  compiler: z.string().nullable(),
});
export type RunnerHealth = z.infer<typeof runnerHealthSchema>;
