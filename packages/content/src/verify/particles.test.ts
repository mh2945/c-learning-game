import { describe, expect, it } from 'vitest';
import type { TemplateId } from '@clg/core';
import type { LoadedContent, Located } from '../source/load.ts';
import type { ParamSpec, TemplateSource } from '../source/schema.ts';
import { PARTICLE_MESSAGE, checkParticles, placeholderParticles } from './particles.ts';

const digits: Record<string, ParamSpec> = { a: { int: [1, 9] }, b: { int: [10, 99] } };

describe('placeholderParticles', () => {
  it.each(['을', '를', '은', '는', '이', '가', '와', '과', '으로', '로'])('flags %s right after a placeholder', (p) => {
    expect(placeholderParticles(`값 {{a}}${p} 봅니다.`, digits)).toEqual([`{{a}}${p}`]);
  });

  it('flags a particle that starts a longer ending, and every hit in a text', () => {
    expect(placeholderParticles('{{a}}로부터 {{b}}와는 {{ a }}을, {{a:hex}}는', digits)).toEqual([
      '{{a}}로',
      '{{b}}와',
      '{{ a }}을',
      '{{a:hex}}는',
    ]);
  });

  it.each([
    ['의', '{{a}}의 값'],
    ['에', '{{a}}에 더합니다'],
    ['이므로', '{{a}}이므로'],
    ['입니다', '{{a}}입니다.'],
    ['이고', '{{a}}이고'],
    ['씩, 번, 보다, 개', '{{a}}씩 {{a}}번 {{a}}보다 {{a}}개'],
    ['이/가 inside a longer word', '{{a}}가지, {{a}}이상'],
    ['a space before the particle', '{{a}} 를'],
    ['a plain word before the particle', '{{a}}개를'],
  ])('allows %s', (_name, text) => {
    expect(placeholderParticles(text, digits)).toEqual([]);
  });

  it('allows a particle that fits every value the placeholder can take', () => {
    const params: Record<string, ParamSpec> = {
      b: { pick: [2, 4, 5, 8] },
      c: { pick: ['빨강', '파랑'] },
      n: { int: [3, 3] },
      x: { int: [1, 300] },
    };
    // 이·사·오·팔 all take 로; 강·랑 take 을; 삼 takes 이; binary ends in 영 or 일, which take 을.
    expect(placeholderParticles('{{b}}로 {{c}}을 {{n}}이 `{{x:bin}}`을', params)).toEqual([]);
    // 1 (일) takes 로, but 3 (삼) takes 으로.
    expect(placeholderParticles('{{x}}로', params)).toEqual(['{{x}}로']);
  });

  it('flags a placeholder whose values cannot be judged', () => {
    const params: Record<string, ParamSpec> = { op: { pick: ['++', '--'] }, v: { pick: ['ink', 'tray'] } };
    expect(placeholderParticles('{{output}}이 {{op}}는 {{v}}를 {{missing}}가', params)).toEqual([
      '{{output}}이',
      '{{op}}는',
      '{{v}}를',
      '{{missing}}가',
    ]);
  });

  it('reads hex digits a–f as letter names, which end in a vowel', () => {
    expect(placeholderParticles('`{{h:hex}}`를', { h: { int: [10, 15] } })).toEqual([]);
    expect(placeholderParticles('`{{h:hex}}`로', { h: { int: [160, 175] } })).toEqual(['`{{h:hex}}`로']);
  });

  it('flags a backtick span that ends in a placeholder', () => {
    expect(placeholderParticles('`{{a}} / {{b}}`를 계산합니다', digits)).toEqual(['`{{a}} / {{b}}`를']);
    expect(placeholderParticles('`plates << {{a}}`은', digits)).toEqual(['`plates << {{a}}`은']);
  });

  it('flags a backtick span whose placeholder is followed only by punctuation', () => {
    expect(placeholderParticles('`left = base + {{a}};`는', digits)).toEqual(['`left = base + {{a}};`는']);
    expect(placeholderParticles('`if (n < {{b}}) {`로', digits)).toEqual(['`if (n < {{b}}) {`로']);
  });

  it('allows a backtick span that ends in fixed text, or holds no placeholder', () => {
    expect(placeholderParticles('`{{a}}시 0분`이 `printf`를 `%.{{a}}f`는 `x{{a}}y`와', digits)).toEqual([]);
  });

  it('pairs backticks left to right and ignores fences', () => {
    const text = '`a` {{a}} `b`를\n\n```text\n{{output}}\n```\n';
    expect(placeholderParticles(text, digits)).toEqual([]);
  });
});

describe('checkParticles', () => {
  const located = (file: string, value: unknown): Located<TemplateSource> => ({ file, value: value as TemplateSource });
  const content = (templates: Record<string, Located<TemplateSource>>): LoadedContent => ({
    chapters: [],
    templates: templates as Record<TemplateId, Located<TemplateSource>>,
    missions: {},
    bosses: {},
  });

  it('warns once per hit with the file and field, and skips mcq', () => {
    const fill = located('02-x/quizzes/t-fill.yaml', {
      type: 'fill-blank',
      id: 't-fill',
      prompt: '{{a}}를 넣습니다',
      explain: '{{a}}의 값입니다',
      template: '// {{a}}는\nint x = ____;',
      options: ['{{a}}', '`{{a}}`과'],
      stdin: '{{a}}\n',
      params: digits,
    });
    const mcq = located('02-x/quizzes/t-mcq.yaml', {
      type: 'mcq',
      id: 't-mcq',
      variants: [{ prompt: '{{a}}를', explain: 'e', options: ['x', 'y'], answer: 0 }],
    });
    expect(checkParticles(content({ 't-fill': fill, 't-mcq': mcq }))).toEqual([
      { level: 'warning', where: '02-x/quizzes/t-fill.yaml prompt', message: `${PARTICLE_MESSAGE}: {{a}}를` },
      { level: 'warning', where: '02-x/quizzes/t-fill.yaml template', message: `${PARTICLE_MESSAGE}: {{a}}는` },
      { level: 'warning', where: '02-x/quizzes/t-fill.yaml options.1', message: `${PARTICLE_MESSAGE}: \`{{a}}\`과` },
    ]);
  });

  it('checks the fixed program of a find-bug template', () => {
    const bug = located('f.yaml', { type: 'find-bug', id: 't', prompt: 'p', explain: 'e', template: 'x', fixed: '// {{a}}가', params: digits });
    expect(checkParticles(content({ t: bug })).map((i) => i.where)).toEqual(['f.yaml fixed']);
  });
});
