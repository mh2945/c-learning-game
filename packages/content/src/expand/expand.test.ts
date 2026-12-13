import { describe, expect, it } from 'vitest';
import { RUN_LIMITS } from '@clg/core';
import type { TemplateId } from '@clg/core';
import type { LoadedContent, Located } from '../source/load.ts';
import type { TemplateSource } from '../source/schema.ts';
import { TemplateError } from './expr.ts';
import { drawAssignments, expandAll, fillInput, fillOutput, renderPlaceholders, seedFor } from './expand.ts';

const off = { allowOutput: false };

describe('seedFor', () => {
  it('is FNV-1a 32-bit', () => {
    expect(seedFor('abc')).toBe(440920331);
  });
});

describe('renderPlaceholders', () => {
  it('substitutes plain, hex and bin forms', () => {
    expect(renderPlaceholders('{{a}}/{{a:hex}}/{{ a:bin }}', { a: 255 }, off)).toBe('255/ff/11111111');
  });
  it('inserts strings as-is', () => {
    expect(renderPlaceholders('{{s}}', { s: 'hi' }, off)).toBe('hi');
  });
  it('rejects bad placeholders', () => {
    expect(() => renderPlaceholders('{{b}}', { a: 1 }, off)).toThrow(TemplateError);
    expect(() => renderPlaceholders('{{b}}', { a: 1 }, off)).toThrow('알 수 없는 자리표시자입니다: b');
    expect(() => renderPlaceholders('{{ b c }}', { a: 1 }, off)).toThrow('알 수 없는 자리표시자입니다: {{ b c }}');
    expect(() => renderPlaceholders('{{a:oct}}', { a: 1 }, off)).toThrow(TemplateError);
    expect(() => renderPlaceholders('{{s:hex}}', { s: 'x' }, off)).toThrow(TemplateError);
    expect(() => renderPlaceholders('{{output}}', {}, off)).toThrow(TemplateError);
  });
  it('keeps {{output}} when allowed', () => {
    expect(renderPlaceholders('{{output}} {{a}}', { a: 1 }, { allowOutput: true })).toBe('{{output}} 1');
  });
  it('keeps {{input}} only when allowed', () => {
    const both = { allowOutput: true, allowInput: true };
    expect(renderPlaceholders('{{input}} {{ input }} {{output}} {{a}}', { a: 1 }, both)).toBe('{{input}} {{ input }} {{output}} 1');
    const message = '{{input}}은 stdin이 있는 템플릿의 prompt·explain에만 쓸 수 있습니다';
    expect(() => renderPlaceholders('{{input}}', {}, off)).toThrow(message);
    expect(() => renderPlaceholders('{{input}}', {}, { allowOutput: true })).toThrow(message);
    expect(() => renderPlaceholders('{{input}}', {}, { allowOutput: true, allowInput: false })).toThrow(message);
  });
  it('leaves C initializers alone', () => {
    const c = 'int a[2][2] = {{1, 2}, {3, 4}};';
    expect(renderPlaceholders(c, {}, off)).toBe(c);
  });
});

describe('drawAssignments', () => {
  it('draws distinct constrained deterministic assignments', () => {
    const run = () => drawAssignments({ a: { int: [1, 20] } }, ['a % 2 == 0'], 6, 7);
    const got = run();
    expect(got).toHaveLength(6);
    expect(got.every((v) => (v.a as number) % 2 === 0)).toBe(true);
    expect(new Set(got.map((v) => JSON.stringify(v))).size).toBe(6);
    expect(run()).toEqual(got);
  });
  it('fails when too few combinations exist', () => {
    expect(() => drawAssignments({ a: { int: [1, 3] } }, [], 6, 1)).toThrow(TemplateError);
    expect(() => drawAssignments({ a: { int: [1, 3] } }, [], 6, 1)).toThrow(/3개/);
  });
  it('finds every combination when exactly enough', () => {
    const got = drawAssignments({ s: { pick: ['x', 'y'] }, a: { int: [1, 3] } }, [], 6, 1);
    expect(got).toHaveLength(6);
  });
});

describe('fillOutput', () => {
  it('replaces {{output}} without trailing newlines', () => {
    expect(fillOutput('결과: {{output}}', 'a\n\n')).toBe('결과: a');
    expect(fillOutput('결과: {{ output }}', 'a\n')).toBe('결과: a');
  });
});

describe('fillInput', () => {
  it('replaces every {{input}} without trailing newlines', () => {
    expect(fillInput('입력: {{ input }}', '3 4\n\n')).toBe('입력: 3 4');
    expect(fillInput('{{input}}/{{input}} {{output}}', '1\n2\n')).toBe('1\n2/1\n2 {{output}}');
  });
  it('inserts $ patterns literally', () => {
    expect(fillInput('{{input}}', "$& $'\n")).toBe("$& $'");
  });
});

const params = { a: { int: [1, 20] as [number, number] } };
function code(over: Record<string, unknown>): TemplateSource {
  return {
    type: 'predict-output',
    id: 't-ok',
    concepts: ['c-x'],
    prompt: '출력은?',
    explain: '결과는 {{output}}입니다.',
    template: 'int x = {{a}};',
    params,
    constraints: [],
    variants: 6,
    ...over,
  } as unknown as TemplateSource;
}
function content(templates: Record<string, TemplateSource>): LoadedContent {
  const rec: Record<string, Located<TemplateSource>> = {};
  for (const [k, v] of Object.entries(templates)) rec[k] = { file: `f/${k}.yaml`, value: v };
  return { books: [], chapters: [], templates: rec as Record<TemplateId, Located<TemplateSource>>, missions: {}, bosses: {} };
}

describe('expandAll', () => {
  it('expands predict-output', () => {
    const { expanded, issues } = expandAll(content({ 't-ok': code({}) }));
    expect(issues).toEqual([]);
    const t = expanded['t-ok' as TemplateId]!.value;
    expect(t.variants).toHaveLength(6);
    for (const v of t.variants) {
      expect(v.type).toBe('predict-output');
      if (v.type === 'predict-output') {
        expect(v.code).not.toContain('{{');
        expect(v.explain).toContain('{{output}}');
      }
    }
  });

  it('expands fill-blank, keeping the blank', () => {
    const src = code({
      type: 'fill-blank',
      template: 'int x = ____ + {{a}};',
      options: ['{{a}}', '{{a:hex}}x'],
      answer: 0,
    });
    const { expanded, issues } = expandAll(content({ 't-ok': src }));
    expect(issues).toEqual([]);
    const v = expanded['t-ok' as TemplateId]!.value.variants[0]!;
    if (v.type !== 'fill-blank') throw new Error('type');
    expect(v.code.split('____')).toHaveLength(2);
    expect(v.options[0]).toBe(String(v.params.a));
    expect(v.options.join()).not.toContain('{{');
  });

  it('expands find-bug fixed', () => {
    const src = code({ type: 'find-bug', template: 'int x = {{a}} / 0;', fixed: 'int x = {{a}};' });
    const { expanded } = expandAll(content({ 't-ok': src }));
    const v = expanded['t-ok' as TemplateId]!.value.variants[0]!;
    if (v.type !== 'find-bug') throw new Error('type');
    expect(v.fixed).toBe(`int x = ${v.params.a};`);
  });

  it('reports unused parameters', () => {
    const { expanded, issues } = expandAll(content({ 't-ok': code({ template: 'int x = 1;' }) }));
    expect(expanded).toEqual({});
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ level: 'error', where: 'f/t-ok.yaml' });
    expect(issues[0]!.message).toBe('쓰지 않는 매개변수입니다: a');
  });

  it('counts hex placeholders in options as use', () => {
    const src = code({ type: 'fill-blank', template: 'int x = ____;', options: ['{{a:hex}}', 'z'], answer: 0 });
    expect(expandAll(content({ 't-ok': src })).issues).toEqual([]);
  });

  it('rejects {{output}} in a predict-output prompt', () => {
    const { issues } = expandAll(content({ 't-ok': code({ prompt: '답은 {{output}}' }) }));
    expect(issues).toHaveLength(1);
    expect(issues[0]!.where).toBe('f/t-ok.yaml');
  });

  it('rejects oversized code', () => {
    const { issues } = expandAll(content({ 't-ok': code({ template: `${'x'.repeat(31998)}{{a:bin}}` }) }));
    expect(issues.map((i) => i.message)).toEqual(['치환한 코드가 32000자를 넘습니다']);
    const bug = code({ type: 'find-bug', template: 'int x = {{a}};', fixed: `${'x'.repeat(31998)}{{a:bin}}` });
    expect(expandAll(content({ 't-ok': bug })).issues.map((i) => i.message)).toEqual(['치환한 수정본이 32000자를 넘습니다']);
  });

  it('passes mcq variants through', () => {
    const mcq = {
      type: 'mcq',
      id: 't-mcq',
      concepts: ['c-x'],
      source: 'https://example.com',
      variants: [
        { prompt: 'p1', explain: 'e1', options: ['a', 'b'], answer: 0 },
        { prompt: 'p2', explain: 'e2', code: 'int x;', options: ['a', 'b'], answer: 1 },
      ],
    } as unknown as TemplateSource;
    const { expanded } = expandAll(content({ 't-mcq': mcq }));
    const t = expanded['t-mcq' as TemplateId]!.value;
    expect(t.source).toBe('https://example.com');
    expect(t.variants).toEqual(mcq.type === 'mcq' ? mcq.variants.map((v) => ({ type: 'mcq', ...v })) : []);
  });

  it('keeps other templates when one fails', () => {
    const { expanded, issues } = expandAll(
      content({ 't-bad': code({ id: 't-bad', template: 'int x;' }), 't-ok': code({}) }),
    );
    expect(Object.keys(expanded)).toEqual(['t-ok']);
    expect(issues).toHaveLength(1);
  });
});

describe('expandAll with stdin', () => {
  const shown = '입력:\n\n```text\n{{input}}\n```';
  const two = { a: { int: [1, 20] as [number, number] }, b: { int: [1, 20] as [number, number] } };
  const errorsOf = (src: TemplateSource) => {
    const { expanded, issues } = expandAll(content({ 't-ok': src }));
    expect(issues.every((i) => i.level === 'error' && i.where === 'f/t-ok.yaml')).toBe(true);
    if (issues.length > 0) expect(expanded).toEqual({});
    return issues.map((i) => i.message);
  };

  it('renders stdin per variant', () => {
    const src = code({ stdin: '{{a}} {{b}}\n', prompt: shown, explain: '{{input}}을 읽어 {{output}}을 냅니다.', params: two });
    const { expanded, issues } = expandAll(content({ 't-ok': src }));
    expect(issues).toEqual([]);
    const variants = expanded['t-ok' as TemplateId]!.value.variants;
    expect(variants).toHaveLength(6);
    for (const v of variants) {
      if (v.type !== 'predict-output') throw new Error('type');
      const { a, b } = v.params;
      expect(v.stdin).toBe(`${a} ${b}\n`);
      expect(v.prompt).toBe(`입력:\n\n\`\`\`text\n${a} ${b}\n\`\`\``);
      expect(v.prompt).not.toContain('{{input}}');
      expect(v.explain).toBe(`${a} ${b}을 읽어 {{output}}을 냅니다.`);
    }
  });

  it('gives fill-blank and find-bug variants their stdin too', () => {
    const fill = code({ type: 'fill-blank', template: 'int x = ____;', options: ['1', '2'], answer: 0, stdin: '{{a}}\n', prompt: shown });
    const bug = code({ type: 'find-bug', template: 'int x = 0;', fixed: 'int x = 1;', stdin: '{{a}}\n', prompt: shown });
    for (const src of [fill, bug]) {
      const { expanded, issues } = expandAll(content({ 't-ok': src }));
      expect(issues).toEqual([]);
      for (const v of expanded['t-ok' as TemplateId]!.value.variants) {
        if (v.type === 'mcq') throw new Error('type');
        expect(v.stdin).toBe(`${v.params.a}\n`);
      }
    }
  });

  it('requires {{input}} in the prompt', () => {
    const messages = errorsOf(code({ stdin: '{{a}}\n', explain: '{{input}}이면 {{output}}입니다.' }));
    expect(messages).toEqual(['stdin이 있는 템플릿은 prompt에 {{input}}을 넣어 입력을 보여 줘야 합니다']);
    expect(messages[0]).toContain('{{input}}');
  });

  it('rejects {{input}} in the explain of a template without stdin', () => {
    expect(errorsOf(code({ explain: '입력은 {{input}}입니다.' }))).toEqual([
      '{{input}}은 stdin이 있는 템플릿의 prompt·explain에만 쓸 수 있습니다',
    ]);
  });

  it('rejects {{input}} and {{output}} inside stdin and {{input}} in code', () => {
    expect(errorsOf(code({ stdin: '{{a}} {{input}}\n', prompt: shown }))).toEqual([
      '{{input}}은 stdin이 있는 템플릿의 prompt·explain에만 쓸 수 있습니다',
    ]);
    expect(errorsOf(code({ stdin: '{{a}} {{output}}\n', prompt: shown }))).toEqual(['여기에서는 {{output}}을 쓸 수 없습니다']);
    expect(errorsOf(code({ template: 'int x = {{a}}; /* {{input}} */', stdin: '1\n', prompt: shown }))).toEqual([
      '{{input}}은 stdin이 있는 템플릿의 prompt·explain에만 쓸 수 있습니다',
    ]);
  });

  it('counts a parameter used only in stdin as used', () => {
    const src = code({ stdin: '{{a}} {{b}}\n', prompt: shown, params: two });
    expect(errorsOf(src)).toEqual([]);
  });

  it('rejects stdin longer than the runner accepts', () => {
    const src = code({ stdin: `${'x'.repeat(RUN_LIMITS.stdinMaxChars + 1)}`, prompt: shown });
    expect(errorsOf(src)).toEqual([`치환한 stdin이 ${RUN_LIMITS.stdinMaxChars}자를 넘습니다`]);
    const filled = code({ stdin: `${'x'.repeat(RUN_LIMITS.stdinMaxChars - 1)}{{a}}`, prompt: shown, params: { a: { int: [10, 99] } } });
    expect(errorsOf(filled)).toEqual([`치환한 stdin이 ${RUN_LIMITS.stdinMaxChars}자를 넘습니다`]);
  });

  it('requires the substituted stdin to end in exactly one newline', () => {
    // The shown input drops trailing newlines, so "5", "5\n" and "5\n\n" would all look the same.
    const message = '치환한 stdin은 줄바꿈 하나로 끝나야 합니다(prompt에 보이는 입력에는 끝 줄바꿈이 드러나지 않습니다)';
    expect(errorsOf(code({ stdin: '{{a}}', prompt: shown }))).toEqual([message]);
    expect(errorsOf(code({ stdin: '{{a}}\n\n', prompt: shown }))).toEqual([message]);
    expect(errorsOf(code({ stdin: '', prompt: shown }))).toEqual([message]);
    const word = { a: { int: [1, 20] as [number, number] }, w: { pick: ['ink\n', 'tray\n'] } };
    expect(errorsOf(code({ stdin: '{{a}} {{w}}\n', prompt: shown, params: word }))).toEqual([message]);
    expect(errorsOf(code({ stdin: '{{a}}\n\n  {{a}}\n', prompt: shown }))).toEqual([]);
  });

  it('adds no stdin key to variants of a template without stdin', () => {
    const { expanded } = expandAll(content({ 't-ok': code({}) }));
    for (const v of expanded['t-ok' as TemplateId]!.value.variants) expect('stdin' in v).toBe(false);
  });
});
