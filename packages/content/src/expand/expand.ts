import { RUN_LIMITS, createRng } from '@clg/core';
import type { ConceptId, QuizTemplate, TemplateId } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { ParamSpec, TemplateSource } from '../source/schema.ts';
import { TemplateError, evalCondition } from './expr.ts';
import type { ParamValues } from './expr.ts';

export { TemplateError, evalCondition } from './expr.ts';
export type { ParamValues } from './expr.ts';

const PLACEHOLDER = /\{\{\s*([a-z][a-z0-9_]*)(?::(hex|bin))?\s*\}\}/g;
const LEFTOVER = /\{\{[^{}]*\}\}/;

/** UTF-8 바이트에 대한 FNV-1a 32비트(부호 없음). */
export function seedFor(id: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(id)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash;
}

export function renderPlaceholders(text: string, vars: ParamValues, opts: { allowOutput: boolean }): string {
  const out = text.replace(PLACEHOLDER, (whole, name: string, fmt: string | undefined) => {
    if (name === 'output') {
      if (opts.allowOutput && fmt === undefined) return whole;
      throw new TemplateError('여기에서는 {{output}}을 쓸 수 없습니다');
    }
    if (!Object.hasOwn(vars, name)) throw new TemplateError(`알 수 없는 자리표시자입니다: ${name}`);
    const value = vars[name] as number | string;
    if (fmt === undefined) return String(value);
    if (typeof value !== 'number') {
      throw new TemplateError(`문자열 매개변수 ${name}에는 :${fmt} 형식을 쓸 수 없습니다`);
    }
    return value.toString(fmt === 'hex' ? 16 : 2);
  });
  // {{output}}은 허용된 경우에만 남아 있으므로 검사 전에 가린다.
  const rest = opts.allowOutput ? out.replace(/\{\{\s*output\s*\}\}/g, '') : out;
  const left = LEFTOVER.exec(rest);
  if (left) throw new TemplateError(`알 수 없는 자리표시자입니다: ${left[0]}`);
  return out;
}

export function drawAssignments(
  params: Readonly<Record<string, ParamSpec>>,
  constraints: readonly string[],
  count: number,
  seed: number,
): ParamValues[] {
  const rng = createRng(seed);
  const seen = new Set<string>();
  const found: ParamValues[] = [];
  for (let attempt = 0; attempt < count * 200 && found.length < count; attempt++) {
    const candidate: Record<string, number | string> = {};
    for (const [name, spec] of Object.entries(params)) {
      candidate[name] = 'int' in spec ? rng.int(spec.int[0], spec.int[1]) : rng.pick(spec.pick);
    }
    const key = JSON.stringify(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    if (constraints.every((c) => evalCondition(c, candidate))) found.push(candidate);
  }
  if (found.length < count) {
    throw new TemplateError(
      `조건을 만족하는 서로 다른 조합이 ${found.length}개뿐이라 변형 ${count}개를 만들 수 없습니다`,
    );
  }
  return found;
}

export function fillOutput(text: string, output: string): string {
  const trimmed = output.replace(/\n+$/, '');
  return text.replace(/\{\{\s*output\s*\}\}/g, () => trimmed);
}

export type DraftVariant =
  | { type: 'mcq'; prompt: string; explain: string; code?: string; options: string[]; answer: number }
  | { type: 'predict-output'; params: ParamValues; prompt: string; explain: string; code: string }
  | {
      type: 'fill-blank';
      params: ParamValues;
      prompt: string;
      explain: string;
      code: string;
      options: string[];
      answer: number;
    }
  | { type: 'find-bug'; params: ParamValues; prompt: string; explain: string; code: string; fixed: string };

export interface ExpandedTemplate {
  id: TemplateId;
  type: QuizTemplate['type'];
  concepts: ConceptId[];
  source?: string;
  variants: DraftVariant[];
}

function usedNames(texts: readonly string[]): Set<string> {
  const used = new Set<string>();
  for (const text of texts) for (const m of text.matchAll(PLACEHOLDER)) used.add(m[1] as string);
  return used;
}

/** subject는 조사까지 붙인 주어다(예: '코드가', '수정본이'). */
function checkSize(subject: string, code: string): void {
  if (code.length > RUN_LIMITS.codeMaxChars) {
    throw new TemplateError(`치환한 ${subject} ${RUN_LIMITS.codeMaxChars}자를 넘습니다`);
  }
}

function expandTemplate(src: TemplateSource): ExpandedTemplate {
  if (src.type === 'mcq') {
    return {
      id: src.id,
      type: 'mcq',
      concepts: src.concepts,
      source: src.source,
      variants: src.variants.map((v) => ({ type: 'mcq', ...v })),
    };
  }

  const raw = [src.template, ...(src.type === 'find-bug' ? [src.fixed] : []), ...(src.type === 'fill-blank' ? src.options : [])];
  const used = usedNames(raw);
  for (const name of Object.keys(src.params)) {
    if (!used.has(name)) throw new TemplateError(`쓰지 않는 매개변수입니다: ${name}`);
  }
  if (src.type === 'predict-output' && /\{\{\s*output\s*\}\}/.test(src.prompt)) {
    throw new TemplateError('predict-output의 prompt에는 {{output}}을 쓸 수 없습니다(정답이 드러납니다)');
  }

  const draws = drawAssignments(src.params, src.constraints, src.variants, seedFor(src.id));
  const sub = (text: string, params: ParamValues): string => renderPlaceholders(text, params, { allowOutput: false });
  const subText = (text: string, params: ParamValues): string => renderPlaceholders(text, params, { allowOutput: true });

  const variants = draws.map((params): DraftVariant => {
    const code = sub(src.template, params);
    checkSize('코드가', code);
    const prompt = subText(src.prompt, params);
    const explain = subText(src.explain, params);
    if (src.type === 'predict-output') return { type: 'predict-output', params, prompt, explain, code };
    if (src.type === 'fill-blank') {
      return {
        type: 'fill-blank',
        params,
        prompt,
        explain,
        code,
        options: src.options.map((o) => sub(o, params)),
        answer: src.answer,
      };
    }
    const fixed = sub(src.fixed, params);
    checkSize('수정본이', fixed);
    return { type: 'find-bug', params, prompt, explain, code, fixed };
  });
  return { id: src.id, type: src.type, concepts: src.concepts, variants };
}

export function expandAll(content: LoadedContent): {
  expanded: Record<TemplateId, Located<ExpandedTemplate>>;
  issues: ContentIssue[];
} {
  const expanded: Record<TemplateId, Located<ExpandedTemplate>> = {};
  const issues: ContentIssue[] = [];
  for (const [id, located] of Object.entries(content.templates)) {
    try {
      expanded[id as TemplateId] = { file: located.file, value: expandTemplate(located.value) };
    } catch (e) {
      if (!(e instanceof TemplateError)) throw e;
      issues.push({ level: 'error', where: located.file, message: e.message });
    }
  }
  return { expanded, issues };
}
