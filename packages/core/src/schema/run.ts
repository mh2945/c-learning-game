import { z } from 'zod';
import { COMPARE_MODES, type CompareMode } from '../grading.ts';

export const RUN_LIMITS = {
  codeMaxChars: 32_000,
  stdinMaxChars: 16_000,
  expectedMaxChars: 16_000,
  maxTests: 20,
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

const runTestSchema = z.strictObject({
  stdin: z.string().max(RUN_LIMITS.stdinMaxChars).default(''),
  expected: z.string().max(RUN_LIMITS.expectedMaxChars),
  mode: compareModeSchema.default('lenient'),
});

// strictObject: the runner is a security boundary, unknown keys are rejected.
export const runRequestSchema = z
  .strictObject({
    code: z.string().min(1).max(RUN_LIMITS.codeMaxChars),
    tests: z.array(runTestSchema).max(RUN_LIMITS.maxTests).optional(),
    stdin: z.string().max(RUN_LIMITS.stdinMaxChars).optional(),
    // How to compile. Omitted means O0. O2 means `-O2 -Werror`; trap means -O2 with a stop on undefined behaviour.
    optLevel: z.enum(OPT_LEVELS).optional(),
  })
  .refine((r) => !(r.tests !== undefined && r.stdin !== undefined), {
    message: 'tests와 stdin은 함께 보낼 수 없습니다',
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

export const testRunResultSchema = z.object({
  passed: z.boolean().nullable(),
  stdout: z.string().max(RUN_LIMITS.outputMaxChars),
  stderr: z.string().max(RUN_LIMITS.outputMaxChars),
  exitCode: z.number().int().nullable(),
  outcome: z.enum(['ok', 'timeout', 'crash', 'output-limit']),
  crashReason: z.string().optional(),
  /** What the program never gave back of the memory it was given, in a sentence; only for a run that came to its end. */
  leak: z.string().optional(),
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
