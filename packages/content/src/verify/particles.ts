// A Korean particle such as 을/를 changes with the last sound of the word before it. When a
// placeholder sits right before such a particle, the variants render it wrong for some values
// ("3를", "`a6`로"). This check finds those sites in template sources; the fix is a fixed word between
// the placeholder and the particle, or a form that never changes (의, 에, 이므로, 입니다, 씩, 번, 보다).

import type { ContentBundle } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import { PLACEHOLDER_SOURCE } from '../expand/expand.ts';
import type { LoadedContent } from '../source/load.ts';
import type { ParamSpec } from '../source/schema.ts';

export const PARTICLE_MESSAGE =
  '자리표시자 바로 뒤에 받침에 따라 바뀌는 조사가 붙어 있어 값에 따라 틀린 조사가 나옵니다. 사이에 고정된 낱말을 넣거나 의·에·입니다처럼 바뀌지 않는 말로 고치십시오';

export const WRONG_PARTICLE_MESSAGE = '숫자 뒤의 조사가 숫자를 읽는 소리와 맞지 않습니다(예: 3을, 4를)';

/** How a word ends when read aloud: in a vowel, in ㄹ, or in another final consonant. */
type Ending = 'vowel' | 'rieul' | 'consonant';

/** The sound-dependent particles. 이 and 가 count only on their own, so 이고, 이므로, 가지 are not hits. */
const PARTICLE = '(으로|로|을|를|은|는|와|과|[이가](?![가-힣]))';
/** A placeholder right before a particle; groups: name, format, particle. */
const PLACEHOLDER_THEN_PARTICLE = new RegExp(PLACEHOLDER_SOURCE + PARTICLE, 'g');
const PLACEHOLDERS = new RegExp(PLACEHOLDER_SOURCE, 'g');
const LEADING_PARTICLE = new RegExp(`^${PARTICLE}`);
/** Inline code spans pair left to right and never cross a line; fence lines hold no particle. */
const CODE_SPAN = /`([^`\n]*)`/g;

/** The endings each particle fits: 를 after a vowel, 을 after a consonant, and so on. 로 also fits ㄹ. */
const FITS: Readonly<Record<string, readonly Ending[]>> = {
  을: ['consonant', 'rieul'],
  은: ['consonant', 'rieul'],
  이: ['consonant', 'rieul'],
  과: ['consonant', 'rieul'],
  으로: ['consonant'],
  를: ['vowel'],
  는: ['vowel'],
  가: ['vowel'],
  와: ['vowel'],
  로: ['vowel', 'rieul'],
};

/** Sino-Korean digit names: 영 일 이 삼 사 오 육 칠 팔 구. A number ending in 0 reads 영, 십, 백, 천 or 만. */
const DIGIT_ENDINGS: readonly Ending[] = [
  'consonant', 'rieul', 'vowel', 'consonant', 'vowel', 'vowel', 'consonant', 'rieul', 'rieul', 'vowel',
];

/** At most this many values of an `int` range are read; any 16 in a row already end in every digit. */
const RANGE_SAMPLE = 4096;

/** The ending of `text` read aloud, or undefined when it cannot be told (an English word, a symbol). */
function endingOf(text: string, hex: boolean): Ending | undefined {
  const last = text.at(-1) ?? '';
  const code = last.codePointAt(0) ?? 0;
  if (code >= 0xac00 && code <= 0xd7a3) {
    const final = (code - 0xac00) % 28;
    return final === 0 ? 'vowel' : final === 8 ? 'rieul' : 'consonant';
  }
  if (last >= '0' && last <= '9') return DIGIT_ENDINGS[Number(last)];
  // Hex digits are read as letter names (에이 … 에프), which all end in a vowel.
  if (hex && /[a-f]/i.test(last)) return 'vowel';
  return undefined;
}

/** Every ending the placeholder can render with, or undefined when some value cannot be judged. */
function endingsOf(name: string, format: string | undefined, params: Readonly<Record<string, ParamSpec>>): Set<Ending> | undefined {
  const spec = Object.hasOwn(params, name) ? params[name] : undefined;
  if (spec === undefined) return undefined;
  const values: (number | string)[] = [];
  if ('int' in spec) {
    const [lo, hi] = spec.int;
    for (let v = lo; v <= Math.min(hi, lo + RANGE_SAMPLE - 1); v++) values.push(v);
  } else {
    values.push(...spec.pick);
  }
  const endings = new Set<Ending>();
  for (const value of values) {
    const text = typeof value === 'number' && format !== undefined ? value.toString(format === 'hex' ? 16 : 2) : String(value);
    const ending = endingOf(text, format === 'hex');
    if (ending === undefined) return undefined;
    endings.add(ending);
  }
  return endings;
}

/** True when `particle` is right after every value the placeholder can take. */
function fitsAll(particle: string, name: string, format: string | undefined, params: Readonly<Record<string, ParamSpec>>): boolean {
  const endings = endingsOf(name, format, params);
  const fits = FITS[particle] ?? [];
  return endings !== undefined && [...endings].every((e) => fits.includes(e));
}

/**
 * The sound-dependent particles in `text` whose form depends on a placeholder, as the source text of
 * each hit. Two shapes are checked:
 * - a placeholder right before the particle: `{{a}}를`;
 * - an inline code span right before the particle whose last spoken part is a placeholder, with only
 *   punctuation after it inside the span: `` `{{a}} / {{b}}`를 ``, `` `x = {{k}};`는 ``.
 * A hit is not reported when the particle fits every value the placeholder can take (`params`).
 */
export function placeholderParticles(text: string, params: Readonly<Record<string, ParamSpec>>): string[] {
  const hits: { at: number; text: string }[] = [];
  for (const m of text.matchAll(PLACEHOLDER_THEN_PARTICLE)) {
    if (!fitsAll(m[3] as string, m[1] as string, m[2], params)) hits.push({ at: m.index, text: m[0] });
  }
  for (const span of text.matchAll(CODE_SPAN)) {
    const particle = LEADING_PARTICLE.exec(text.slice(span.index + span[0].length));
    if (particle === null) continue;
    const placeholders = [...(span[1] as string).matchAll(PLACEHOLDERS)];
    const last = placeholders.at(-1);
    if (last === undefined) continue;
    // Text after the last placeholder that is read aloud (a letter, digit or Hangul) decides the particle.
    if (/[0-9A-Za-z가-힣]/.test((span[1] as string).slice(last.index + last[0].length))) continue;
    if (!fitsAll(particle[1] as string, last[1] as string, last[2], params)) {
      hits.push({ at: span.index, text: span[0] + (particle[1] as string) });
    }
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.text);
}

/** A number on its own at the end of a text: `3`, `1,000`, `2.0`, `C99`. A digit that ends a name is not one. */
const LAST_NUMBER = /(?:^|[^0-9A-Za-z_.])(C?[0-9]+(?:[.,][0-9]+)*)$/;
const DIGIT_THEN_PARTICLE = new RegExp(`(?<=[0-9])${PARTICLE}`, 'g');

/** The particles in `text` that do not fit the number right before them, outside or inside a code span. */
export function wrongParticles(text: string): string[] {
  const prose = text.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '');
  const hits: { at: number; text: string }[] = [];
  const judge = (at: number, spoken: string, shown: string, particle: string): void => {
    const number = LAST_NUMBER.exec(spoken)?.[1];
    const ending = number === undefined ? undefined : endingOf(number, false);
    if (ending !== undefined && !(FITS[particle] ?? []).includes(ending)) hits.push({ at, text: (shown || number) + particle });
  };
  for (const m of prose.matchAll(DIGIT_THEN_PARTICLE)) judge(m.index, prose.slice(0, m.index), '', m[1] as string);
  for (const span of prose.matchAll(CODE_SPAN)) {
    const particle = LEADING_PARTICLE.exec(prose.slice(span.index + span[0].length))?.[1];
    // Punctuation at the end of the span is not read aloud.
    if (particle !== undefined) judge(span.index, (span[1] as string).replace(/[^0-9A-Za-z가-힣]+$/, ''), span[0], particle);
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.text);
}

/** Warnings for every hit of `wrongParticles` in the text a player sees, code left out. */
export function checkBundleParticles(bundle: ContentBundle): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const check = (where: string, text: string): void => {
    for (const hit of new Set(wrongParticles(text))) {
      issues.push({ level: 'warning', where, message: `${WRONG_PARTICLE_MESSAGE}: ${hit}` });
    }
  };
  for (const chapter of bundle.chapters) {
    check(`${chapter.id} title`, chapter.title);
    for (const c of chapter.concepts) check(`${c.id} name`, c.name);
    for (const n of chapter.nodes) {
      check(`${n.id} title`, n.title);
      if (n.kind === 'lesson') check(`${n.id} body`, n.body);
    }
    for (const part of ['prologue', 'epilogue'] as const) {
      const story = chapter[part];
      if (story === undefined) continue;
      check(`${chapter.id} ${part} title`, story.title);
      story.scenes.forEach((s, i) => check(`${chapter.id} ${part} scenes.${i}`, s.text));
      if ('history' in story) story.history.forEach((h, i) => check(`${chapter.id} ${part} history.${i}`, h.fact));
    }
  }
  for (const m of Object.values(bundle.missions)) {
    check(`${m.id} title`, m.title);
    check(`${m.id} prompt`, m.prompt);
    m.hints.forEach((h, i) => check(`${m.id} hints.${i}`, h));
    m.rules.forEach((r, i) => check(`${m.id} rules.${i}`, r.text));
  }
  for (const t of Object.values(bundle.templates)) {
    t.variants.forEach((v, i) => {
      check(`${t.id} variants.${i}.prompt`, v.prompt);
      check(`${t.id} variants.${i}.explain`, v.explain);
      if (v.type === 'mcq') v.options.forEach((o, j) => check(`${t.id} variants.${i}.options.${j}`, o));
    });
  }
  for (const b of Object.values(bundle.bosses)) {
    check(`${b.id} name`, b.name);
    if (b.reward.title !== null) check(`${b.id} title`, b.reward.title);
  }
  return issues;
}

/** Warnings for every hit of `placeholderParticles` in the code-type template sources (mcq has no placeholders). */
export function checkParticles(content: LoadedContent): ContentIssue[] {
  const issues: ContentIssue[] = [];
  for (const { file, value: t } of Object.values(content.templates)) {
    if (t.type === 'mcq') continue;
    const fields: [field: string, text: string][] = [['prompt', t.prompt], ['explain', t.explain], ['template', t.template]];
    if (t.type === 'find-bug') fields.push(['fixed', t.fixed]);
    if (t.type === 'fill-blank') t.options.forEach((o, i) => fields.push([`options.${i}`, o]));
    if (t.stdin !== undefined) fields.push(['stdin', t.stdin]);
    for (const [field, text] of fields) {
      for (const hit of placeholderParticles(text, t.params)) {
        issues.push({ level: 'warning', where: `${file} ${field}`, message: `${PARTICLE_MESSAGE}: ${hit}` });
      }
    }
  }
  return issues;
}
