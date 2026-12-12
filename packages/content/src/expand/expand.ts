import { RUN_LIMITS, createRng } from '@clg/core';
import type { ConceptId, QuizTemplate, TemplateId } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import type { McqExpectation, ParamSpec, TemplateSource } from '../source/schema.ts';
import { TemplateError, evalCondition } from './expr.ts';
import type { ParamValues } from './expr.ts';

export { TemplateError, evalCondition } from './expr.ts';
export type { ParamValues } from './expr.ts';

/** `{{name}}`, `{{name:hex}}` or `{{name:bin}}`, white space allowed inside the braces; groups: name, format. */
export const PLACEHOLDER_SOURCE = String.raw`\{\{\s*([a-z][a-z0-9_]*)(?::(hex|bin))?\s*\}\}`;
const PLACEHOLDER = new RegExp(PLACEHOLDER_SOURCE, 'g');
const LEFTOVER = /\{\{[^{}]*\}\}/;
const STDIN_END_MESSAGE =
  '치환한 stdin은 줄바꿈 하나로 끝나야 합니다(prompt에 보이는 입력에는 끝 줄바꿈이 드러나지 않습니다)';

/** UTF-8 바이트에 대한 FNV-1a 32비트(부호 없음). */
export function seedFor(id: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(id)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash;
}

/** 판정 단계나 변형마다 채우는 예약 자리표시자 `{{output}}`·`{{input}}`(안쪽 공백 허용). */
function reservedPattern(name: 'output' | 'input'): RegExp {
  return new RegExp(`\\{\\{\\s*${name}\\s*\\}\\}`, 'g');
}

/**
 * 매개변수 자리표시자를 값으로 바꾼다. `{{output}}`은 `allowOutput`일 때, `{{input}}`은 `allowInput`일 때만
 * 그대로 남기고(나중에 fillOutput·fillInput이 채운다), 아니면 TemplateError다.
 */
export function renderPlaceholders(
  text: string,
  vars: ParamValues,
  opts: { allowOutput: boolean; allowInput?: boolean },
): string {
  const allowInput = opts.allowInput === true;
  const out = text.replace(PLACEHOLDER, (whole, name: string, fmt: string | undefined) => {
    if (name === 'output') {
      if (opts.allowOutput && fmt === undefined) return whole;
      throw new TemplateError('여기에서는 {{output}}을 쓸 수 없습니다');
    }
    if (name === 'input') {
      if (allowInput && fmt === undefined) return whole;
      throw new TemplateError('{{input}}은 stdin이 있는 템플릿의 prompt·explain에만 쓸 수 있습니다');
    }
    if (!Object.hasOwn(vars, name)) throw new TemplateError(`알 수 없는 자리표시자입니다: ${name}`);
    const value = vars[name] as number | string;
    if (fmt === undefined) return String(value);
    if (typeof value !== 'number') {
      throw new TemplateError(`문자열 매개변수 ${name}에는 :${fmt} 형식을 쓸 수 없습니다`);
    }
    return value.toString(fmt === 'hex' ? 16 : 2);
  });
  // {{output}}·{{input}}은 허용된 경우에만 남아 있으므로 검사 전에 가린다.
  let rest = out;
  if (opts.allowOutput) rest = rest.replace(reservedPattern('output'), '');
  if (allowInput) rest = rest.replace(reservedPattern('input'), '');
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

/** 예약 자리표시자를 모두 값으로 바꾼다. 끝 줄바꿈은 떼고, `$`가 치환 패턴으로 해석되지 않게 함수로 넘긴다. */
function fillReserved(text: string, name: 'output' | 'input', value: string): string {
  const trimmed = value.replace(/\n+$/, '');
  return text.replace(reservedPattern(name), () => trimmed);
}

export function fillOutput(text: string, output: string): string {
  return fillReserved(text, 'output', output);
}

export function fillInput(text: string, stdin: string): string {
  return fillReserved(text, 'input', stdin);
}

/** 코드형 변형의 `stdin`은 치환한 입력이다. 템플릿에 `stdin`이 없으면 키 자체가 없다. */
export type DraftVariant =
  | {
      type: 'mcq';
      prompt: string;
      explain: string;
      code?: string;
      expect?: McqExpectation;
      stdin?: string;
      warns?: true;
      options: string[];
      answer: number;
    }
  | { type: 'predict-output'; params: ParamValues; prompt: string; explain: string; code: string; stdin?: string }
  | {
      type: 'fill-blank';
      params: ParamValues;
      prompt: string;
      explain: string;
      code: string;
      stdin?: string;
      options: string[];
      answer: number;
    }
  | { type: 'find-bug'; params: ParamValues; prompt: string; explain: string; code: string; stdin?: string; fixed: string };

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

  // stdin에만 쓰인 매개변수도 prompt의 {{input}}으로 학습자에게 보이므로 쓰인 것으로 센다.
  const raw = [
    src.template,
    ...(src.stdin === undefined ? [] : [src.stdin]),
    ...(src.type === 'find-bug' ? [src.fixed] : []),
    ...(src.type === 'fill-blank' ? src.options : []),
  ];
  const used = usedNames(raw);
  for (const name of Object.keys(src.params)) {
    if (!used.has(name)) throw new TemplateError(`쓰지 않는 매개변수입니다: ${name}`);
  }
  if (src.type === 'predict-output' && reservedPattern('output').test(src.prompt)) {
    throw new TemplateError('predict-output의 prompt에는 {{output}}을 쓸 수 없습니다(정답이 드러납니다)');
  }
  if (src.stdin !== undefined && !reservedPattern('input').test(src.prompt)) {
    throw new TemplateError('stdin이 있는 템플릿은 prompt에 {{input}}을 넣어 입력을 보여 줘야 합니다');
  }

  const draws = drawAssignments(src.params, src.constraints, src.variants, seedFor(src.id));
  const sub = (text: string, params: ParamValues): string => renderPlaceholders(text, params, { allowOutput: false });
  const allowInput = src.stdin !== undefined;
  const subText = (text: string, params: ParamValues): string =>
    renderPlaceholders(text, params, { allowOutput: true, allowInput });

  const variants = draws.map((params): DraftVariant => {
    const code = sub(src.template, params);
    checkSize('코드가', code);
    const stdin = src.stdin === undefined ? undefined : sub(src.stdin, params);
    if (stdin !== undefined && stdin.length > RUN_LIMITS.stdinMaxChars) {
      throw new TemplateError(`치환한 stdin이 ${RUN_LIMITS.stdinMaxChars}자를 넘습니다`);
    }
    // fillInput drops trailing newlines, so the learner could not tell "5", "5\n" and "5\n\n" apart.
    if (stdin !== undefined && (!stdin.endsWith('\n') || stdin.endsWith('\n\n'))) {
      throw new TemplateError(STDIN_END_MESSAGE);
    }
    // {{output}}은 판정 단계에서 채운다. {{input}}은 여기에서 이 변형의 입력으로 채운다.
    const shown = (text: string): string => {
      const rendered = subText(text, params);
      return stdin === undefined ? rendered : fillInput(rendered, stdin);
    };
    const prompt = shown(src.prompt);
    const explain = shown(src.explain);
    const input = stdin === undefined ? {} : { stdin };
    if (src.type === 'predict-output') return { type: 'predict-output', params, prompt, explain, code, ...input };
    if (src.type === 'fill-blank') {
      return {
        type: 'fill-blank',
        params,
        prompt,
        explain,
        code,
        ...input,
        options: src.options.map((o) => sub(o, params)),
        answer: src.answer,
      };
    }
    const fixed = sub(src.fixed, params);
    checkSize('수정본이', fixed);
    return { type: 'find-bug', params, prompt, explain, code, ...input, fixed };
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
