import { describe, expect, it } from 'vitest';
import type { TemplateId } from '@clg/core';
import type { LoadedContent, Located } from '../source/load.ts';
import type { TemplateSource } from '../source/schema.ts';
import { TemplateError } from './expr.ts';
import { drawAssignments, expandAll, fillOutput, renderPlaceholders, seedFor } from './expand.ts';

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
  return { chapters: [], templates: rec as Record<TemplateId, Located<TemplateSource>>, missions: {}, bosses: {} };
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
