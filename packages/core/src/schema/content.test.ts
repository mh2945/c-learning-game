import { describe, it, expect } from 'vitest';
import {
  bossSchema,
  chapterSchema,
  contentBundleSchema,
  quizTemplateSchema,
  missionSchema,
  findMissingRefs,
  prologueSchema,
} from './content.ts';
import { RUN_LIMITS } from './run.ts';
import { chapterIdSchema, conceptIdSchema } from './ids.ts';
import { makeBundle } from '../test-fixtures.ts';

describe('content schema', () => {
  it('fixture bundle parses', () => {
    expect(contentBundleSchema.safeParse(makeBundle()).success).toBe(true);
  });
  it('rejects malformed ids', () => {
    expect(chapterIdSchema.safeParse('C01').success).toBe(false);
    expect(chapterIdSchema.safeParse('c1').success).toBe(false);
    expect(chapterIdSchema.safeParse('cpp01').success).toBe(true);
    expect(conceptIdSchema.safeParse('c03.int-div').success).toBe(true);
  });
  it('mcq template without source is rejected', () => {
    const t = { ...makeBundle().templates['c01-q-t6']! };
    delete t.source;
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('fill-blank code must contain exactly one ____', () => {
    const t = { id: 'c01-q-fb', type: 'fill-blank', concepts: ['c01.printf'],
      variants: [{ type: 'fill-blank', prompt: 'p', explain: 'e', code: 'int x;', options: ['a', 'b'], answer: 0 }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('find-bug bugLine must be within code lines', () => {
    const t = { id: 'c01-q-fbug', type: 'find-bug', concepts: ['c01.printf'],
      variants: [{ type: 'find-bug', prompt: 'p', explain: 'e', code: 'a\nb', bugLine: 3, fixed: 'a\nc' }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('find-bug bugLine ignores trailing newlines in the code', () => {
    const t = (bugLine: number) => ({ id: 'c01-q-fbug', type: 'find-bug', concepts: ['c01.printf'],
      variants: [{ type: 'find-bug', prompt: 'p', explain: 'e', code: 'a\nb\n', bugLine, fixed: 'a\nc\n' }] });
    expect(quizTemplateSchema.safeParse(t(3)).success).toBe(false);
    expect(quizTemplateSchema.safeParse(t(2)).success).toBe(true);
  });
  it('record keys must equal the inner id', () => {
    const b = makeBundle();
    b.templates['c01-q-t1'] = { ...b.templates['c01-q-t1']!, id: 'c01-q-t9' };
    const r = contentBundleSchema.safeParse(b);
    expect(r.success).toBe(false);
    expect(r.error?.issues).toEqual([
      expect.objectContaining({ path: ['templates', 'c01-q-t1', 'id'], message: '키와 id가 다릅니다: c01-q-t1 ≠ c01-q-t9' }),
    ]);
    const all = makeBundle();
    all.templates['c01-q-t1'] = { ...all.templates['c01-q-t1']!, id: 'c01-q-t9' };
    all.missions['c01-m-hello'] = { ...all.missions['c01-m-hello']!, id: 'c01-m-bye' };
    all.bosses['c01-boss'] = { ...all.bosses['c01-boss']!, id: 'c02-boss' };
    const paths = contentBundleSchema.safeParse(all).error?.issues.map((i) => i.path);
    expect(paths).toEqual([
      ['templates', 'c01-q-t1', 'id'],
      ['missions', 'c01-m-hello', 'id'],
      ['bosses', 'c01-boss', 'id'],
    ]);
  });
  it('variant type must match template type', () => {
    const t = { ...makeBundle().templates['c01-q-t1']!, type: 'mcq', source: 'https://x.example' };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('mission needs at least one visible test; test defaults applied', () => {
    const m = makeBundle().missions['c01-m-hello']!;
    expect(missionSchema.safeParse({ ...m, tests: [{ expected: 'x', visible: false }] }).success).toBe(false);
    const parsed = missionSchema.parse({ ...m, tests: [{ expected: 'x', visible: true }] });
    expect(parsed.tests[0]).toEqual({ stdin: '', expected: 'x', visible: true, mode: 'lenient' });
  });
  it('a mission has no rules unless given, and a rule needs a check it can make', () => {
    const { rules: _rules, ...m } = makeBundle().missions['c01-m-hello']!;
    expect(missionSchema.parse(m).rules).toEqual([]);
    const withRule = (rule: object) => missionSchema.safeParse({ ...m, rules: [rule] }).success;
    expect(withRule({ text: 't', uses: ['+=', ['++', '+= 1']], format: ['%x', '%.2f'], notInText: ['7'], notAsNumber: ['0x1f4'] })).toBe(true);
    expect(withRule({ text: 't' })).toBe(false);
    expect(withRule({ text: 't', uses: [] })).toBe(false);
    expect(withRule({ text: '', uses: ['+='] })).toBe(false);
    expect(withRule({ text: 't', format: ['%5d'] })).toBe(false);
    expect(withRule({ text: 't', use: ['+='] })).toBe(false);
    // A check that could never fail, or never match, is a slip of the author's.
    for (const uses of [' ', '// x', '#include <a.h>']) expect(withRule({ text: 't', uses: [uses] }), uses).toBe(false);
    expect(withRule({ text: 't', uses: [['+=', '/* x */']] })).toBe(false);
    for (const value of ['0x1cO', '-1', 'ten', '1 2', '']) expect(withRule({ text: 't', notAsNumber: [value] }), value).toBe(false);
    expect(withRule({ text: 't', notAsNumber: ['0x1c0', '1234.4', '1.5e3'] })).toBe(true);
    expect(withRule({ text: 't', freesAll: true })).toBe(true);
    expect(withRule({ text: 't', freesAll: false })).toBe(false);
  });
  it('boss hp/attack must be positive integers and chapter order a non-negative integer', () => {
    const boss = makeBundle().bosses['c01-boss']!;
    expect(bossSchema.safeParse(boss).success).toBe(true);
    for (const bad of [0, -5, 1.5]) {
      expect(bossSchema.safeParse({ ...boss, hp: bad }).success).toBe(false);
      expect(bossSchema.safeParse({ ...boss, attack: bad }).success).toBe(false);
    }
    const ch = makeBundle().chapters[0]!;
    expect(chapterSchema.safeParse({ ...ch, order: 0 }).success).toBe(true);
    expect(chapterSchema.safeParse({ ...ch, order: -1 }).success).toBe(false);
    expect(chapterSchema.safeParse({ ...ch, order: 1.5 }).success).toBe(false);
  });
  it('mcq and fill-blank options must all be distinct', () => {
    const t6 = makeBundle().templates['c01-q-t6']!;
    const dup = quizTemplateSchema.safeParse({ ...t6, variants: [{ ...t6.variants[0]!, options: ['%d', '%s', '%d'] }] });
    expect(dup.success).toBe(false);
    expect(dup.error?.issues.map((i) => i.message)).toContain('보기는 모두 서로 달라야 합니다');
    const fb = (options: string[]) => ({ id: 'c01-q-fb', type: 'fill-blank', concepts: ['c01.printf'],
      variants: [{ type: 'fill-blank', prompt: 'p', explain: 'e', code: 'printf("____");', options, answer: 0 }] });
    expect(quizTemplateSchema.safeParse(fb(['%d', '%d'])).success).toBe(false);
    expect(quizTemplateSchema.safeParse(fb(['%d', '%s'])).success).toBe(true);
  });
  it('template source must be an https:// URL', () => {
    const t6 = makeBundle().templates['c01-q-t6']!;
    for (const bad of ['http://en.cppreference.com/w/c', 'ftp://example.com/x', 'javascript:alert(1)', 'not a url']) {
      expect(quizTemplateSchema.safeParse({ ...t6, source: bad }).success).toBe(false);
    }
    expect(quizTemplateSchema.safeParse({ ...t6, source: 'https://en.cppreference.com/w/c' }).success).toBe(true);
  });
  it('mission tests and starter respect RUN_LIMITS', () => {
    const m = makeBundle().missions['c01-m-hello']!;
    const ok = { stdin: '', expected: 'x', visible: true };
    const tests = (n: number) => Array.from({ length: n }, () => ok);
    expect(missionSchema.safeParse({ ...m, tests: tests(RUN_LIMITS.maxTests) }).success).toBe(true);
    expect(missionSchema.safeParse({ ...m, tests: tests(RUN_LIMITS.maxTests + 1) }).success).toBe(false);
    const long = (n: number) => 'x'.repeat(n);
    expect(missionSchema.safeParse({ ...m, tests: [{ ...ok, stdin: long(RUN_LIMITS.stdinMaxChars) }] }).success).toBe(true);
    expect(missionSchema.safeParse({ ...m, tests: [{ ...ok, stdin: long(RUN_LIMITS.stdinMaxChars + 1) }] }).success).toBe(false);
    expect(missionSchema.safeParse({ ...m, tests: [{ ...ok, expected: long(RUN_LIMITS.expectedMaxChars + 1) }] }).success).toBe(false);
    expect(missionSchema.safeParse({ ...m, starter: long(RUN_LIMITS.codeMaxChars) }).success).toBe(true);
    expect(missionSchema.safeParse({ ...m, starter: long(RUN_LIMITS.codeMaxChars + 1) }).success).toBe(false);
  });
  it('findMissingRefs reports dangling references', () => {
    const b = makeBundle();
    expect(findMissingRefs(b)).toEqual([]);
    const quiz = b.chapters[0]!.nodes.find(n => n.kind === 'quiz')!;
    if (quiz.kind === 'quiz') quiz.templateIds.push('c01-q-ghost');
    delete b.missions['c01-m-hello'];
    const errs = findMissingRefs(b);
    expect(errs).toContain('c01-quiz-1 -> c01-q-ghost');
    expect(errs).toContain('c01-mission-1 -> c01-m-hello');
    expect(errs).toContain('c01-boss -> c01-m-hello');
  });
});

describe('prologue schema', () => {
  const prologue = {
    title: '서막',
    scenes: [{ for: 'shared', text: 'x' }],
    history: [{ year: 1972, fact: 'C was created.', source: 'https://example.com/c' }],
  };
  it('rejects a history source that is not https', () => {
    const bad = { ...prologue, history: [{ ...prologue.history[0]!, source: 'http://example.com/c' }] };
    expect(prologueSchema.safeParse(bad).success).toBe(false);
    expect(prologueSchema.safeParse(prologue).success).toBe(true);
  });
  it('accepts a chapter without a prologue', () => {
    const ch = makeBundle().chapters[0]!;
    expect(chapterSchema.safeParse(ch).success).toBe(true);
    expect(chapterSchema.safeParse({ ...ch, prologue }).success).toBe(true);
  });
});
