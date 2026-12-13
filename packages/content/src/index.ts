export type { ContentIssue } from './issues.ts';
export {
  MAX_CODE_VARIANTS,
  MAX_HINTS,
  MIN_CODE_VARIANTS,
  MIN_MCQ_VARIANTS,
  RESERVED_PARAMS,
  bookSourceSchema,
  bossSourceSchema,
  chapterSourceSchema,
  epilogueSourceSchema,
  missionSourceSchema,
  nodeSourceSchema,
  paramSpecSchema,
  prologueSourceSchema,
  templateSourceSchema,
} from './source/schema.ts';
export type { BossSource, ChapterSource, EpilogueSource, MissionSource, NodeSource, ParamSpec, PrologueSource, TemplateSource } from './source/schema.ts';
export { programBlocks, findRawHtml, proseLength } from './source/markdown.ts';
export { normalizeNewlines, stripTrailingNewlines } from './source/text.ts';
export { loadBooks } from './source/load.ts';
export type { LoadedBook, LoadedChapter, LoadedContent, Located } from './source/load.ts';
export {
  PLACEHOLDER_SOURCE,
  TemplateError,
  drawAssignments,
  evalCondition,
  expandAll,
  fillInput,
  fillOutput,
  renderPlaceholders,
  seedFor,
} from './expand/expand.ts';
export type { DraftVariant, ExpandedTemplate, ParamValues } from './expand/expand.ts';
export { HEADROOM_MS, jobId, planJobs, unrunnableReason } from './verify/jobs.ts';
export {
  ATTRIBUTE_MESSAGE,
  FORBIDDEN_MESSAGE,
  HAS_INCLUDE_MESSAGE,
  HEADER_NAME_COMMENT_MESSAGE,
  TRIGRAPH_MESSAGE,
  forbiddenReason,
  hasForbiddenDirective,
  normalizeForDirectives,
} from './verify/forbidden.ts';
export { PARTICLE_MESSAGE, checkParticles, placeholderParticles } from './verify/particles.ts';
export type { JobProgram, RunJob } from './verify/jobs.ts';
export { evaluate } from './verify/evaluate.ts';
export type { Evaluation } from './verify/evaluate.ts';
export { stableStringify } from './util/stable-json.ts';
export { CACHE_VERSION, cacheKey, isCacheable, openRunCache, regrade, runnerFingerprint } from './verify/cache.ts';
export type { RunCache, RunnerFingerprint } from './verify/cache.ts';
export { defaultConcurrency, runJobs } from './verify/pool.ts';
export type { DisposableRunner, RunJobsOptions } from './verify/pool.ts';
export { assembleBundle, computeContentHash, withoutBooks } from './build/assemble.ts';
export { CHAPTER_MINIMUMS, EPILOGUE_LIMITS, PROLOGUE_LIMITS, checkStructure } from './verify/structure.ts';
export { buildContent } from './pipeline.ts';
export type { BuildOptions, BuildResult } from './pipeline.ts';
export { exitCodeFor, formatIssues } from './report.ts';
export {
  IDIOM_LINE_PATTERNS,
  MIN_REFERENCE_CHARS,
  ORIGINALITY_WINDOW,
  REFERENCE_PDF_NAMES,
  findOverlaps,
  normalizeForOriginality,
} from './originality/match.ts';
export type { Overlap, TextUnit } from './originality/match.ts';
export { collectTextUnits } from './originality/units.ts';
export {
  extractWithPdftotext,
  loadReferenceText,
  mainCheckoutRoot,
  resolveReferencePdfs,
} from './originality/reference.ts';
export { runOriginality } from './originality/run.ts';
