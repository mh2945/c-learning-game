import { BUG_GUTTER_COLUMNS } from '@clg/core';
import type { ContentBundle } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { CODE_COLUMNS, checkWidth } from './width.ts';

const line = (n: number): string => 'x'.repeat(n);
const { page, prompt, question } = CODE_COLUMNS;

/** A bundle with one lesson, one mission and one template, holding only what checkWidth reads. */
const bundle = (over: { body?: string; starter?: string; prompt?: string; template?: object }): ContentBundle =>
  ({
    chapters: [{ id: 'c01', nodes: [{ id: 'c01-lesson-a', kind: 'lesson', body: over.body ?? '' }, { id: 'c01-quiz', kind: 'quiz' }] }],
    missions: { 'c01-m-a': { id: 'c01-m-a', starter: over.starter ?? '', prompt: over.prompt ?? '' } },
    templates: over.template === undefined ? {} : { 'c01-q-a': { id: 'c01-q-a', ...over.template } },
    bosses: {},
  }) as unknown as ContentBundle;

describe('checkWidth', () => {
  it('lets code that fits through', () => {
    const fits = bundle({
      body: `본문은 ${line(200)} 길어도 됩니다.\n\n\`\`\`c\n${line(page)}\n\`\`\`\n\n\`\`\`text\n${line(page)}\n\`\`\`\n`,
      starter: `int a;\n${line(page)}`,
      prompt: `${line(200)}\n\n\`\`\`text\n${line(prompt)}\n\`\`\`\n`,
      template: { type: 'predict-output', variants: [{ type: 'predict-output', code: line(question) }] },
    });
    expect(checkWidth(fits)).toEqual([]);
    const bug = { type: 'find-bug', variants: [{ type: 'find-bug', code: line(question - BUG_GUTTER_COLUMNS) }] };
    expect(checkWidth(bundle({ template: bug }))).toEqual([]);
  });

  it('warns about a lesson block of any language and names its line', () => {
    const wide = bundle({ body: `글\n\n\`\`\`text\n${line(page + 1)}\n\`\`\`\n` });
    expect(checkWidth(wide)).toEqual([
      { level: 'warning', where: 'c01-lesson-a body', message: `3행 코드 블록의 폭이 ${page + 1}칸입니다(최대 ${page}칸, 한글은 2칸)` },
    ]);
  });

  it('warns about starter code', () => {
    expect(checkWidth(bundle({ starter: '가'.repeat(page / 2 + 1) }))).toEqual([
      { level: 'warning', where: 'c01-m-a starter', message: `코드의 폭이 ${page + 2}칸입니다(최대 ${page}칸, 한글은 2칸)` },
    ]);
  });

  it('warns about a sample in a mission prompt', () => {
    const wide = `글\n\n\`\`\`text\n1\n\`\`\`\n\n\`\`\`text\n짧음\n${line(prompt + 1)}\n\`\`\`\n`;
    expect(checkWidth(bundle({ prompt: wide }))).toEqual([
      { level: 'warning', where: 'c01-m-a prompt', message: `7행 코드 블록의 폭이 ${prompt + 1}칸입니다(최대 ${prompt}칸, 한글은 2칸)` },
    ]);
  });

  it('warns once per template, about its widest variant, and counts the line numbers of a bug question', () => {
    const code = (n: number) => ({ type: 'find-bug', code: line(n) });
    const at = question - BUG_GUTTER_COLUMNS;
    expect(checkWidth(bundle({ template: { type: 'find-bug', variants: [code(at + 1), code(at + 3), code(at)] } }))).toEqual([
      { level: 'warning', where: 'c01-q-a variants.1.code', message: `코드의 폭이 줄 번호까지 ${question + 3}칸입니다(최대 ${question}칸, 한글은 2칸)` },
    ]);
  });

  it('skips a question without code', () => {
    expect(checkWidth(bundle({ template: { type: 'mcq', variants: [{ type: 'mcq' }] } }))).toEqual([]);
  });
});
