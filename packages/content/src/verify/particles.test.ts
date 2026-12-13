import { describe, expect, it } from 'vitest';
import type { ContentBundle, TemplateId } from '@clg/core';
import type { LoadedContent, Located } from '../source/load.ts';
import type { ParamSpec, TemplateSource } from '../source/schema.ts';
import { PARTICLE_MESSAGE, WRONG_PARTICLE_MESSAGE, checkBundleParticles, checkParticles, placeholderParticles, wrongParticles } from './particles.ts';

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
    books: [],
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

describe('wrongParticles', () => {
  it.each([
    ['0는', '영은'], ['1를', '일을'], ['2은', '이는'], ['3를', '삼을'], ['4이', '사가'], ['5과', '오와'],
    ['6로', '육으로'], ['7으로', '칠로'], ['8는', '팔은'], ['9을', '구를'], ['10가', '십이'], ['100와', '백과'], ['1.5은', '일점오는'],
  ])('flags %s (read %s)', (wrong) => {
    expect(wrongParticles(`값 ${wrong} 봅니다`)).toEqual([wrong]);
  });

  it.each(['0은', '1로', '2를', '3으로', '4가', '5와', '6이', '7을', '8로', '9는', '10은', 'C99는', 'C11은', '1,000을', '2.0은'])('allows %s', (right) => {
    expect(wrongParticles(`값 ${right} 봅니다`)).toEqual([]);
  });

  it('reads a code span by its last spoken character', () => {
    expect(wrongParticles('`sum = 3;`는 `x`를 `a = 12`은 `(0)`는')).toEqual(['`sum = 3;`는', '`a = 12`은', '`(0)`는']);
    // Not judged: an English word, a hex number, a digit that ends a name (3 may be read 삼 or 쓰리), and Hangul.
    expect(wrongParticles('`printf`은 `0x1f`을 `0x13`를 `count3`는 int3를 `3번`를 7가지 5이상')).toEqual([]);
  });

  it('skips code blocks', () => {
    expect(wrongParticles('글\n\n```text\n3를\n```\n')).toEqual([]);
  });
});

describe('checkBundleParticles', () => {
  it('reads every text a player sees and reports a hit once per place', () => {
    const bundle = {
      chapters: [
        {
          id: 'c01',
          title: '3를',
          concepts: [{ id: 'c01.a', name: '3를' }],
          nodes: [{ id: 'c01-lesson-a', kind: 'lesson', title: '3를', body: '3를 3를' }],
          prologue: { title: '3를', scenes: [{ for: 'shared', text: '3를' }], history: [{ year: 1972, fact: '3를', source: 'https://x' }] },
          epilogue: { title: '3를', scenes: [{ for: 'shared', text: '3를' }] },
        },
      ],
      missions: { 'c01-m-a': { id: 'c01-m-a', title: '3를', prompt: '3를', hints: ['3를'], rules: [{ text: '3를' }], starter: '3를', tests: [] } },
      templates: {
        'c01-q-a': {
          id: 'c01-q-a',
          type: 'mcq',
          variants: [
            { type: 'mcq', prompt: '3를', explain: '3를', options: ['3를', 'b'], answer: 0, code: '3를' },
            { type: 'mcq', prompt: '3을', explain: '3을', options: ['a', 'b'], answer: 0 },
          ],
        },
      },
      bosses: { 'c01-boss': { id: 'c01-boss', name: '3를', reward: { title: '3를', titleAliases: [], cosmetic: null } } },
    } as unknown as ContentBundle;
    const issues = checkBundleParticles(bundle);
    expect(issues.every((i) => i.level === 'warning' && i.message === `${WRONG_PARTICLE_MESSAGE}: 3를`)).toBe(true);
    expect(issues.map((i) => i.where)).toEqual([
      'c01 title',
      'c01.a name',
      'c01-lesson-a title',
      'c01-lesson-a body',
      'c01 prologue title',
      'c01 prologue scenes.0',
      'c01 prologue history.0',
      'c01 epilogue title',
      'c01 epilogue scenes.0',
      'c01-m-a title',
      'c01-m-a prompt',
      'c01-m-a hints.0',
      'c01-m-a rules.0',
      'c01-q-a variants.0.prompt',
      'c01-q-a variants.0.explain',
      'c01-q-a variants.0.options.0',
      'c01-boss name',
      'c01-boss title',
    ]);
  });
});
