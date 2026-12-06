import type { Rng } from './rng.ts';
import { compareOutput } from './grading.ts';
import type { QuizTemplate, QuizVariant } from './schema/content.ts';
import type { TemplateId } from './schema/ids.ts';

export const QUIZ_PASS_RATIO = 0.8;

export interface QuizHistory {
  seen: Record<TemplateId, number[]>;
  last: Record<TemplateId, number>;
}

export const EMPTY_HISTORY: QuizHistory = Object.freeze({
  seen: Object.freeze({}),
  last: Object.freeze({}),
}) as QuizHistory;

export interface QuizItem {
  templateId: TemplateId;
  variantIndex: number;
  /** mcq/fill-blank: 화면 위치 -> 원래 보기 인덱스 순열. 그 외 null. */
  optionOrder: number[] | null;
}

export type QuizAnswer =
  | { kind: 'choice'; index: number }
  | { kind: 'text'; text: string }
  | { kind: 'line'; line: number };

/** 안 본 변형 중에서 고른다. 다 봤으면 직전 변형을 뺀 나머지에서 고른다. */
export function pickVariant(
  templateId: TemplateId,
  variantCount: number,
  history: QuizHistory,
  rng: Rng,
): number {
  if (variantCount <= 1) return 0;
  const seen = history.seen[templateId] ?? [];
  const all = Array.from({ length: variantCount }, (_, i) => i);
  const unseen = all.filter(i => !seen.includes(i));
  if (unseen.length > 0) return rng.pick(unseen);
  const last = history.last[templateId];
  return rng.pick(all.filter(i => i !== last));
}

export function makeItem(template: QuizTemplate, history: QuizHistory, rng: Rng): QuizItem {
  const variantIndex = pickVariant(template.id, template.variants.length, history, rng);
  const variant = template.variants[variantIndex];
  const optionOrder =
    variant && (variant.type === 'mcq' || variant.type === 'fill-blank')
      ? rng.shuffle(variant.options.map((_, i) => i))
      : null;
  return { templateId: template.id, variantIndex, optionOrder };
}

export function buildQuizSet(
  templateIds: readonly TemplateId[],
  setSize: number,
  templates: Readonly<Record<TemplateId, QuizTemplate>>,
  history: QuizHistory,
  rng: Rng,
): QuizItem[] {
  const valid = [...new Set(templateIds)].filter(id => templates[id] !== undefined);
  const count = (id: TemplateId): number => history.seen[id]?.length ?? 0;
  const ordered = rng.shuffle(valid).sort((a, b) => count(a) - count(b));
  return ordered
    .slice(0, Math.max(0, Math.min(setSize, valid.length)))
    .map(id => makeItem(templates[id] as QuizTemplate, history, rng));
}

export function recordSeen(history: QuizHistory, items: readonly QuizItem[]): QuizHistory {
  const seen: Record<TemplateId, number[]> = {};
  for (const [id, list] of Object.entries(history.seen)) seen[id] = [...list];
  const last: Record<TemplateId, number> = { ...history.last };
  for (const item of items) {
    const list = seen[item.templateId] ?? [];
    if (!list.includes(item.variantIndex)) list.push(item.variantIndex);
    seen[item.templateId] = list;
    last[item.templateId] = item.variantIndex;
  }
  return { seen, last };
}

export function gradeAnswer(variant: QuizVariant, item: QuizItem, answer: QuizAnswer): boolean {
  switch (answer.kind) {
    case 'choice': {
      if (variant.type !== 'mcq' && variant.type !== 'fill-blank') return false;
      if (!item.optionOrder) return false;
      if (!Number.isInteger(answer.index) || answer.index < 0 || answer.index >= item.optionOrder.length) {
        return false;
      }
      return item.optionOrder[answer.index] === variant.answer;
    }
    case 'text':
      return variant.type === 'predict-output' && compareOutput(answer.text, variant.expected, 'lenient');
    case 'line':
      return variant.type === 'find-bug' && answer.line === variant.bugLine;
  }
}

export function scoreQuiz(results: readonly boolean[]): { correct: number; total: number; passed: boolean } {
  const total = results.length;
  const correct = results.filter(Boolean).length;
  return { correct, total, passed: total > 0 && correct / total >= QUIZ_PASS_RATIO };
}
